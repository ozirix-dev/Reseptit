begin;

-- Keep editorial state private. A missing projection identifies a legacy
-- automated assessment, whose visible status AND matches cannot be trusted.
alter table recipe_book.proposals add column public_status text
  check (public_status in ('review_pending','duplicate_blocked','clarification_needed'));
alter table recipe_book.receipts add column projection_version smallint not null default 0
  check (projection_version in (0,1));

create function recipe_book.submitter_projection(proposal recipe_book.proposals) returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object(
    'status', case
      when (proposal).status in ('withdrawn','approved_for_preparation','changes_requested','rejected','checking')
        then (proposal).status
      else coalesce((proposal).public_status, 'review_pending') end,
    'publicMatches', case
      when (proposal).status in ('withdrawn','checking') or (proposal).public_status is null then '[]'::jsonb
      else (proposal).public_matches end)
$$;

-- Old receipts may contain the internal state of an already-existing proposal.
-- Project these on read; preserve their fingerprint and the original evidence.
create function recipe_book.legacy_write_projection(response jsonb) returns jsonb
language sql immutable set search_path = ''
as $$
  select case when response ? 'status' then (response - 'publicMatches') || jsonb_build_object('status',
    case when response->>'status' in ('withdrawn','approved_for_preparation','changes_requested','rejected','checking')
      then response->>'status' else 'review_pending' end)
    else response end
$$;
revoke all on function recipe_book.submitter_projection(recipe_book.proposals),
  recipe_book.legacy_write_projection(jsonb) from public,anon,authenticated,service_role;

create or replace function recipe_book.read_book(recipe_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare actor uuid := recipe_book.member(); result jsonb;
begin
  perform recipe_book.no_store();
  if recipe_id is not null then
    select jsonb_build_object('id',r.id,'revision',r.revision,'content',r.content,'updatedAt',r.updated_at,'projectionVersion',1)
      into result from recipe_book.recipes r where r.id = recipe_id and r.owner_id = actor;
    return result;
  end if;
  return jsonb_build_object('recipes', coalesce((
    select jsonb_agg(to_jsonb(item)) from (
      select r.id, r.revision, r.content->>'title' as title, r.updated_at as "updatedAt"
      from recipe_book.recipes r where r.owner_id = actor order by r.updated_at desc, r.id limit 100
    ) item
  ), '[]'), 'proposals', coalesce((
    select jsonb_agg(to_jsonb(item)) from (
      select p.id, p.recipe_id as "recipeId", p.recipe_revision as revision,
        recipe_book.submitter_projection(p)->>'status' as status,
        recipe_book.submitter_projection(p)->'publicMatches' as "publicMatches"
      from recipe_book.proposals p where p.owner_id = actor order by p.created_at desc, p.id limit 100
    ) item
  ), '[]'), 'isEditor', exists(select from recipe_book.editorial_users e where e.user_id = actor), 'projectionVersion',1);
end $$;

create or replace function recipe_book.write_book(action text, target uuid, expected_revision integer, value jsonb,
  request_id uuid, rights_version text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := recipe_book.member();
  request_hash bytea;
  prior recipe_book.receipts%rowtype;
  recipe recipe_book.recipes%rowtype;
  proposal recipe_book.proposals%rowtype;
  result jsonb;
begin
  perform recipe_book.no_store();
  if request_id is null or action is null or action not in ('create','update','delete','propose','withdraw') then
    raise exception using errcode = '22023', message = 'Invalid request';
  end if;
  request_hash := sha256(convert_to(jsonb_build_array(action,target,expected_revision,value,rights_version)::text,'UTF8'));
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 59126));
  select * into prior from recipe_book.receipts r where r.owner_id = actor and r.request_id = write_book.request_id;
  if found then
    if prior.fingerprint <> request_hash then raise exception using errcode = '22023', message = 'Request already used'; end if;
    return case when prior.projection_version = 1 then prior.response
      else recipe_book.legacy_write_projection(prior.response) || jsonb_build_object('projectionVersion',1) end;
  end if;

  if action = 'withdraw' then
    select * into proposal from recipe_book.proposals p where p.id = target and p.owner_id = actor for update;
    if not found or proposal.recipe_revision is distinct from expected_revision or
       proposal.status not in ('checking','owner_review_pending','clarification_needed','duplicate_blocked','changes_requested','approved_for_preparation')
      then raise exception using errcode = '40001', message = 'Submission no longer available'; end if;
    update recipe_book.proposals p set status = 'withdrawn', snapshot = '{}'::jsonb, review_detail = null, public_matches = '[]', public_status = null
      where p.id = proposal.id;
    update recipe_book.queue_revision set revision = revision + 1 where singleton;
    result := jsonb_build_object('id',proposal.id,'revision',proposal.recipe_revision,'status','withdrawn');
  elsif action = 'create' then
    insert into recipe_book.recipes (owner_id,content) values (actor,value) returning * into recipe;
    result := jsonb_build_object('id',recipe.id,'revision',recipe.revision);
  else
    select * into recipe from recipe_book.recipes r where r.id = target and r.owner_id = actor for update;
    if not found or recipe.revision is distinct from expected_revision then
      raise exception using errcode = '40001', message = 'Recipe missing or version changed';
    end if;
    if action = 'update' then
      update recipe_book.recipes r set content = value, revision = r.revision + 1, updated_at = now()
        where r.id = recipe.id returning * into recipe;
      result := jsonb_build_object('id',recipe.id,'revision',recipe.revision);
    elsif action = 'delete' then
      delete from recipe_book.recipes r where r.id = recipe.id;
      update recipe_book.queue_revision set revision = revision + 1 where singleton;
      result := jsonb_build_object('id',recipe.id,'revision',recipe.revision,'deleted',true);
    else
      if rights_version is distinct from 'recipe-proposal-v1' then
        raise exception using errcode = '22023', message = 'Explicit rights confirmation required';
      end if;
      insert into recipe_book.proposals (recipe_id,owner_id,recipe_revision,snapshot,rights_version)
        values (recipe.id,actor,recipe.revision,recipe.content - 'notes',rights_version)
        on conflict (recipe_id,recipe_revision) do nothing returning * into proposal;
      if not found then
        select * into proposal from recipe_book.proposals p where p.recipe_id = recipe.id and p.recipe_revision = recipe.revision;
      end if;
      result := jsonb_build_object('id',proposal.id,'revision',proposal.recipe_revision,'status',recipe_book.submitter_projection(proposal)->>'status');
    end if;
  end if;
  result := result || jsonb_build_object('projectionVersion',1);
  insert into recipe_book.receipts (owner_id,request_id,fingerprint,response,projection_version)
    values (actor,write_book.request_id,request_hash,result,1);
  return result;
end $$;

create or replace function recipe_book.page(kind text, page_offset integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare actor uuid := recipe_book.member(); result jsonb;
begin
  perform recipe_book.no_store();
  if page_offset is null or page_offset < 0 or page_offset > 1000000 or page_offset % 100 <> 0 then
    raise exception using errcode = '22023', message = 'Invalid page offset';
  end if;
  if kind = 'recipes' then
    select coalesce(jsonb_agg(to_jsonb(item)), '[]'::jsonb) into result from (
      select r.id, r.revision, r.content->>'title' as title, r.updated_at as "updatedAt", 1 as "projectionVersion"
      from recipe_book.recipes r where r.owner_id = actor
      order by r.updated_at desc, r.id limit 100 offset page_offset
    ) item;
  elsif kind = 'proposals' then
    select coalesce(jsonb_agg(to_jsonb(item)), '[]'::jsonb) into result from (
      select p.id, p.recipe_id as "recipeId", p.recipe_revision as revision,
        recipe_book.submitter_projection(p)->>'status' as status,
        recipe_book.submitter_projection(p)->'publicMatches' as "publicMatches", 1 as "projectionVersion"
      from recipe_book.proposals p where p.owner_id = actor
      order by p.created_at desc, p.id limit 100 offset page_offset
    ) item;
  elsif kind = 'editorial' then
    if not exists (select from recipe_book.editorial_users e where e.user_id = actor) then
      raise exception using errcode = '42501', message = 'Editorial access required';
    end if;
    select coalesce(jsonb_agg(to_jsonb(item)), '[]'::jsonb) into result from (
      select p.id, p.recipe_revision as revision, p.snapshot, p.status,
        p.rights_version as "rightsVersion", p.library_revision as "libraryRevision",
        p.review_detail as "reviewDetail", 1 as "projectionVersion"
      from recipe_book.proposals p where p.status = 'owner_review_pending'
      order by p.created_at, p.id limit 100 offset page_offset
    ) item;
  else
    raise exception using errcode = '22023', message = 'Invalid page kind';
  end if;
  return result;
end $$;

create or replace function recipe_book.cursor_page(kind text, after_cursor jsonb default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := recipe_book.member();
  cursor_at timestamptz;
  cursor_id uuid;
  rows jsonb := '[]'::jsonb;
  last_row jsonb;
  next_cursor jsonb := null;
begin
  perform recipe_book.no_store();
  if kind is null or kind not in ('recipes','proposals','editorial') then
    raise exception using errcode = '22023', message = 'Invalid page kind';
  end if;
  if after_cursor is not null then
    if jsonb_typeof(after_cursor) <> 'object'
      or not (after_cursor ? 'at' and after_cursor ? 'id' and after_cursor ? 'kind')
      or (select count(*) from jsonb_object_keys(after_cursor)) <> 3
      or jsonb_typeof(after_cursor->'at') <> 'string'
      or jsonb_typeof(after_cursor->'id') <> 'string'
      or after_cursor->>'kind' is distinct from kind then
      raise exception using errcode = '22023', message = 'Invalid page cursor';
    end if;
    begin
      cursor_at := (after_cursor->>'at')::timestamptz;
      cursor_id := (after_cursor->>'id')::uuid;
    exception when others then
      raise exception using errcode = '22023', message = 'Invalid page cursor';
    end;
    if not isfinite(cursor_at) then
      raise exception using errcode = '22023', message = 'Invalid page cursor';
    end if;
  end if;
  if kind = 'recipes' then
    select coalesce(jsonb_agg(to_jsonb(item) ORDER BY item."sortAt" DESC, item.id ASC), '[]'::jsonb) into rows from (
      select r.id, r.revision, r.content->>'title' as title,
        r.updated_at as "updatedAt", r.updated_at as "sortAt"
      from recipe_book.recipes r
      where r.owner_id = actor and (after_cursor is null or
        r.updated_at < cursor_at or (r.updated_at = cursor_at and r.id > cursor_id))
      order by r.updated_at desc, r.id asc limit 101
    ) item;
  elsif kind = 'proposals' then
    select coalesce(jsonb_agg(to_jsonb(item) ORDER BY item."sortAt" DESC, item.id ASC), '[]'::jsonb) into rows from (
      select p.id, p.recipe_id as "recipeId", p.recipe_revision as revision,
        recipe_book.submitter_projection(p)->>'status' as status,
        recipe_book.submitter_projection(p)->'publicMatches' as "publicMatches", p.created_at as "sortAt"
      from recipe_book.proposals p
      where p.owner_id = actor and (after_cursor is null or
        p.created_at < cursor_at or (p.created_at = cursor_at and p.id > cursor_id))
      order by p.created_at desc, p.id asc limit 101
    ) item;
  else
    if not exists (select from recipe_book.editorial_users e where e.user_id = actor) then
      raise exception using errcode = '42501', message = 'Editorial access required';
    end if;
    select coalesce(jsonb_agg(to_jsonb(item) ORDER BY item."sortAt" ASC, item.id ASC), '[]'::jsonb) into rows from (
      select p.id, p.recipe_revision as revision, p.snapshot, p.status,
        p.rights_version as "rightsVersion", p.library_revision as "libraryRevision",
        p.review_detail as "reviewDetail", p.created_at as "sortAt"
      from recipe_book.proposals p where p.status = 'owner_review_pending'
        and (after_cursor is null or p.created_at > cursor_at or
          (p.created_at = cursor_at and p.id > cursor_id))
      order by p.created_at asc, p.id asc limit 101
    ) item;
  end if;
  if jsonb_array_length(rows) > 100 then
    last_row := rows->99;
    next_cursor := jsonb_build_object('kind',kind,'at',last_row->>'sortAt','id',last_row->>'id');
    rows := rows - 100;
  end if;
  return jsonb_build_object('items',rows,'nextCursor',next_cursor,'projectionVersion',1);
end $$;

-- An old server must fail instead of returning its private-derived assessment.
-- Retain the old RPC signature and grants, but make every old write fail closed.
create or replace function recipe_book.check_finish(proposal_id uuid, submitter uuid, queue_revision bigint, assessment text,
  corpus_revision text, public_matches jsonb, review_detail jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  raise exception using errcode = '22023', message = 'Submission check contract requires an update';
end $$;

create function recipe_book.check_finish_v2(proposal_id uuid, submitter uuid, queue_revision bigint, assessment text,
  corpus_revision text, public_matches jsonb, review_detail jsonb, visible_assessment text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare actual_revision bigint;
begin
  if assessment is null or assessment not in ('owner_review_pending','duplicate_blocked','clarification_needed') or
     corpus_revision is null or corpus_revision !~ '^[0-9a-f]{40}$' or
     visible_assessment is null or visible_assessment not in ('review_pending','duplicate_blocked','clarification_needed') or
     (assessment = 'owner_review_pending' and visible_assessment <> 'review_pending') or
     (assessment = 'duplicate_blocked') <> (visible_assessment = 'duplicate_blocked') or
     jsonb_typeof(public_matches) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Invalid assessment';
  end if;
  if jsonb_array_length(public_matches) > 8 or
     (visible_assessment = 'review_pending' and jsonb_array_length(public_matches) <> 0) or
     exists (select from jsonb_array_elements(public_matches) as row(item)
       where jsonb_typeof(item) <> 'object' or item - array['title','path'] <> '{}'::jsonb or
         jsonb_typeof(item->'title') is distinct from 'string' or
         jsonb_typeof(item->'path') is distinct from 'string' or
         item->>'path' !~ '^/([a-z0-9-]+/)+$') then
    raise exception using errcode = '22023', message = 'Invalid visible matches';
  end if;
  perform 1 from recipe_book.proposals p where p.id = proposal_id and p.owner_id = submitter and p.status = 'checking' for update;
  if not found then return false; end if;
  select revision into actual_revision from recipe_book.queue_revision for update;
  if actual_revision is null or actual_revision is distinct from queue_revision then
    return false;
  end if;
  update recipe_book.proposals p set status = assessment, public_status = visible_assessment, library_revision = corpus_revision,
    public_matches = check_finish_v2.public_matches, review_detail = check_finish_v2.review_detail where p.id = proposal_id;
  if assessment = 'owner_review_pending' then update recipe_book.queue_revision set revision = revision + 1 where singleton; end if;
  return true;
end $$;

create function public.recipe_book_check_finish_v2(proposal_id uuid, submitter uuid, queue_revision bigint, assessment text,
  corpus_revision text, public_matches jsonb, review_detail jsonb, visible_assessment text) returns boolean
language sql set search_path = '' as $$
  select recipe_book.check_finish_v2(proposal_id,submitter,queue_revision,assessment,corpus_revision,public_matches,review_detail,visible_assessment)
$$;
revoke all on function public.recipe_book_check_finish_v2(uuid,uuid,bigint,text,text,jsonb,jsonb,text),
  recipe_book.check_finish_v2(uuid,uuid,bigint,text,text,jsonb,jsonb,text) from public,anon,authenticated,service_role;
grant execute on function public.recipe_book_check_finish_v2(uuid,uuid,bigint,text,text,jsonb,jsonb,text),
  recipe_book.check_finish_v2(uuid,uuid,bigint,text,text,jsonb,jsonb,text) to service_role;

notify pgrst, 'reload schema';
commit;

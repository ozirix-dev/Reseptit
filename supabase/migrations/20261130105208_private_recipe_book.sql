begin;

create schema if not exists recipe_book;
revoke all on schema recipe_book from public, anon, authenticated;
grant usage on schema recipe_book to authenticated, service_role;

create table recipe_book.recipes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  revision integer not null default 1 check (revision > 0),
  content jsonb not null,
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index recipe_book_recipes_owner_idx on recipe_book.recipes (owner_id, updated_at desc, id);

create table recipe_book.proposals (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null,
  owner_id uuid not null,
  recipe_revision integer not null,
  snapshot jsonb not null,
  rights_confirmed_at timestamptz not null default now(),
  rights_version text not null check (rights_version = 'recipe-proposal-v1'),
  status text not null default 'checking' check (status in (
    'checking', 'duplicate_blocked', 'clarification_needed', 'owner_review_pending',
    'withdrawn', 'changes_requested', 'rejected', 'approved_for_preparation'
  )),
  library_revision text,
  public_matches jsonb not null default '[]',
  review_detail jsonb,
  actor_id uuid references auth.users on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (recipe_id, owner_id) references recipe_book.recipes (id, owner_id) on delete cascade,
  unique (recipe_id, recipe_revision)
);
create index recipe_book_proposals_owner_idx on recipe_book.proposals (owner_id, created_at desc, id);
create index recipe_book_proposals_queue_idx on recipe_book.proposals (status, created_at, id);
create table recipe_book.receipts (
  owner_id uuid not null references auth.users on delete cascade,
  request_id uuid not null,
  fingerprint bytea not null,
  response jsonb not null,
  primary key (owner_id, request_id)
);
create table recipe_book.editorial_users (
  user_id uuid primary key references auth.users on delete cascade
);
create table recipe_book.queue_revision (
  singleton boolean primary key default true check (singleton),
  revision bigint not null default 0
);
insert into recipe_book.queue_revision default values;

alter table recipe_book.recipes enable row level security;
alter table recipe_book.proposals enable row level security;
alter table recipe_book.receipts enable row level security;
alter table recipe_book.editorial_users enable row level security;
alter table recipe_book.queue_revision enable row level security;
create policy recipe_book_own_recipe on recipe_book.recipes for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy recipe_book_own_proposal on recipe_book.proposals for select to authenticated
  using ((select auth.uid()) = owner_id);

create function recipe_book.member() returns uuid
language plpgsql stable set search_path = ''
as $$
declare member_id uuid := auth.uid();
begin
  if member_id is null or coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'false' then
    raise exception using errcode = '42501', message = 'Sign-in required';
  end if;
  return member_id;
end $$;

create function recipe_book.no_store() returns void
language sql volatile set search_path = ''
as $$ select set_config('response.headers', '[{"Cache-Control":"private, no-store"}]', true)::text $$;

create function recipe_book.valid_content(value jsonb) returns boolean
language plpgsql immutable set search_path = ''
as $$
begin
  if jsonb_typeof(value) is distinct from 'object' or length(value::text) > 30000 then return false; end if;
  if value - array['title','ingredients','instructions','servings','sourceUrl','notes'] <> '{}'::jsonb
     or jsonb_typeof(value->'title') is distinct from 'string'
     or length(btrim(value->>'title')) not between 1 and 180
     or jsonb_typeof(value->'ingredients') is distinct from 'array'
     or jsonb_typeof(value->'instructions') is distinct from 'array'
     or jsonb_array_length(value->'ingredients') > 100
     or jsonb_array_length(value->'instructions') > 80 then return false; end if;
  if value ? 'servings' and value->'servings' <> 'null'::jsonb and
     (jsonb_typeof(value->'servings') <> 'number' or (value->>'servings') !~ '^[1-9][0-9]{0,2}$') then return false; end if;
  if value ? 'sourceUrl' and value->'sourceUrl' <> 'null'::jsonb and
     (jsonb_typeof(value->'sourceUrl') <> 'string' or length(value->>'sourceUrl') > 2048
       or (value->>'sourceUrl') !~ '^https://[^[:space:]]+$') then return false; end if;
  if value ? 'notes' and (jsonb_typeof(value->'notes') <> 'string' or length(value->>'notes') > 6000) then return false; end if;
  if exists (select from jsonb_array_elements(value->'ingredients') as row(item)
             where jsonb_typeof(item) <> 'object' or item - array['item','amount','unit'] <> '{}'::jsonb
               or jsonb_typeof(item->'item') is distinct from 'string' or length(btrim(item->>'item')) not between 1 and 240
               or jsonb_typeof(item->'unit') is distinct from 'string' or length(item->>'unit') > 48
               or (item ? 'amount' and item->'amount' <> 'null'::jsonb and
                  (jsonb_typeof(item->'amount') <> 'number' or (item->>'amount') !~ '^[0-9]{1,7}(\.[0-9]{1,6})?$'))) then return false; end if;
  return not exists (select from jsonb_array_elements(value->'instructions') as row(item)
                     where jsonb_typeof(item) <> 'string' or length(btrim(item #>> '{}')) not between 1 and 3000);
end $$;
alter table recipe_book.recipes add constraint recipe_book_valid_content check (recipe_book.valid_content(content));

create function recipe_book.read_book(recipe_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare actor uuid := recipe_book.member(); result jsonb;
begin
  perform recipe_book.no_store();
  if recipe_id is not null then
    select jsonb_build_object('id',r.id,'revision',r.revision,'content',r.content,'updatedAt',r.updated_at)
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
      select p.id, p.recipe_id as "recipeId", p.recipe_revision as revision, p.status, p.public_matches as "publicMatches"
      from recipe_book.proposals p where p.owner_id = actor order by p.created_at desc, p.id limit 100
    ) item
  ), '[]'), 'isEditor', exists(select from recipe_book.editorial_users e where e.user_id = actor));
end $$;

create function recipe_book.write_book(action text, target uuid, expected_revision integer, value jsonb,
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
    return prior.response;
  end if;

  if action = 'withdraw' then
    select * into proposal from recipe_book.proposals p where p.id = target and p.owner_id = actor for update;
    if not found or proposal.recipe_revision is distinct from expected_revision or
       proposal.status not in ('checking','owner_review_pending','clarification_needed','duplicate_blocked','changes_requested','approved_for_preparation')
      then raise exception using errcode = '40001', message = 'Submission no longer available'; end if;
    update recipe_book.proposals p set status = 'withdrawn', snapshot = '{}'::jsonb, review_detail = null, public_matches = '[]'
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
      result := jsonb_build_object('id',proposal.id,'revision',proposal.recipe_revision,'status',proposal.status);
    end if;
  end if;
  insert into recipe_book.receipts values (actor,write_book.request_id,request_hash,result);
  return result;
end $$;

create function recipe_book.editorial(proposal_id uuid, expected_revision integer, decision text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare actor uuid := recipe_book.member(); result jsonb;
begin
  perform recipe_book.no_store();
  if not exists (select from recipe_book.editorial_users e where e.user_id = actor) then
    raise exception using errcode = '42501', message = 'Editorial access required';
  end if;
  if proposal_id is null and decision is null then
    return coalesce((select jsonb_agg(to_jsonb(item)) from (
      select p.id, p.recipe_revision as revision, p.snapshot, p.status, p.rights_version as "rightsVersion",
             p.library_revision as "libraryRevision", p.review_detail as "reviewDetail"
      from recipe_book.proposals p where p.status = 'owner_review_pending'
      order by p.created_at, p.id limit 100
    ) item), '[]');
  end if;
  if decision is null or decision not in ('approved_for_preparation','changes_requested','rejected') then
    raise exception using errcode = '22023', message = 'Invalid decision';
  end if;
  update recipe_book.proposals p set status = decision, actor_id = actor, decided_at = now()
    where p.id = proposal_id and p.recipe_revision = expected_revision and p.status = 'owner_review_pending'
    returning jsonb_build_object('id',p.id,'status',p.status) into result;
  if not found then raise exception using errcode = '40001', message = 'Submission no longer available'; end if;
  update recipe_book.queue_revision set revision = revision + 1 where singleton;
  return result;
end $$;

create function recipe_book.check_input(proposal_id uuid, submitter uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id',p.id,'revision',p.recipe_revision,'snapshot',p.snapshot,
    'queueRevision',(select revision::text from recipe_book.queue_revision),
    'pending',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'snapshot',q.snapshot))
      from recipe_book.proposals q where q.id <> p.id and q.status in ('owner_review_pending','approved_for_preparation')), '[]'))
  from recipe_book.proposals p where p.id = proposal_id and p.owner_id = submitter and p.status = 'checking'
$$;

create function recipe_book.check_finish(proposal_id uuid, submitter uuid, queue_revision bigint, assessment text,
  corpus_revision text, public_matches jsonb, review_detail jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare actual_revision bigint;
begin
  if assessment is null or assessment not in ('owner_review_pending','duplicate_blocked','clarification_needed') or
     corpus_revision is null or corpus_revision !~ '^[0-9a-f]{40}$' then
    raise exception using errcode = '22023', message = 'Invalid assessment';
  end if;
  perform 1 from recipe_book.proposals p where p.id = proposal_id and p.owner_id = submitter and p.status = 'checking' for update;
  if not found then return false; end if;
  select revision into actual_revision from recipe_book.queue_revision for update;
  if actual_revision <> queue_revision then return false; end if;
  update recipe_book.proposals p set status = assessment, library_revision = corpus_revision,
    public_matches = check_finish.public_matches, review_detail = check_finish.review_detail where p.id = proposal_id;
  if assessment = 'owner_review_pending' then update recipe_book.queue_revision set revision = revision + 1 where singleton; end if;
  return true;
end $$;

create function public.recipe_book_read(recipe_id uuid default null) returns jsonb
language sql set search_path = '' as $$ select recipe_book.read_book(recipe_id) $$;
create function public.recipe_book_write(action text, target uuid, expected_revision integer, value jsonb, request_id uuid, rights_version text) returns jsonb
language sql set search_path = '' as $$ select recipe_book.write_book(action,target,expected_revision,value,request_id,rights_version) $$;
create function public.recipe_book_editorial(proposal_id uuid default null, expected_revision integer default null, decision text default null) returns jsonb
language sql set search_path = '' as $$ select recipe_book.editorial(proposal_id,expected_revision,decision) $$;
create function public.recipe_book_check_input(proposal_id uuid, submitter uuid) returns jsonb
language sql set search_path = '' as $$ select recipe_book.check_input(proposal_id,submitter) $$;
create function public.recipe_book_check_finish(proposal_id uuid, submitter uuid, queue_revision bigint, assessment text,
  corpus_revision text, public_matches jsonb, review_detail jsonb) returns boolean
language sql set search_path = '' as $$ select recipe_book.check_finish(proposal_id,submitter,queue_revision,assessment,corpus_revision,public_matches,review_detail) $$;

revoke all on all tables in schema recipe_book from public, anon, authenticated, service_role;
revoke all on all functions in schema recipe_book from public, anon, authenticated, service_role;
revoke all on function public.recipe_book_read(uuid),public.recipe_book_write(text,uuid,integer,jsonb,uuid,text),
 public.recipe_book_editorial(uuid,integer,text),public.recipe_book_check_input(uuid,uuid),
 public.recipe_book_check_finish(uuid,uuid,bigint,text,text,jsonb,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.recipe_book_read(uuid),recipe_book.read_book(uuid),
 public.recipe_book_write(text,uuid,integer,jsonb,uuid,text),recipe_book.write_book(text,uuid,integer,jsonb,uuid,text),
 public.recipe_book_editorial(uuid,integer,text),recipe_book.editorial(uuid,integer,text) to authenticated;
grant execute on function public.recipe_book_check_input(uuid,uuid),recipe_book.check_input(uuid,uuid),
 public.recipe_book_check_finish(uuid,uuid,bigint,text,text,jsonb,jsonb),
 recipe_book.check_finish(uuid,uuid,bigint,text,text,jsonb,jsonb) to service_role;

-- Explicitly paged, owner-scoped access. Keep the original read RPC compatible.
create function recipe_book.page(kind text, page_offset integer) returns jsonb
language plpgsql security definer set search_path = ''
as $
declare actor uuid := recipe_book.member(); result jsonb;
begin
  perform recipe_book.no_store();
  if page_offset is null or page_offset < 0 or page_offset > 1000000 or page_offset % 100 <> 0 then
    raise exception using errcode = '22023', message = 'Invalid page offset';
  end if;
  if kind = 'recipes' then
    select coalesce(jsonb_agg(to_jsonb(item)), '[]'::jsonb) into result from (
      select r.id, r.revision, r.content->>'title' as title, r.updated_at as "updatedAt"
      from recipe_book.recipes r where r.owner_id = actor
      order by r.updated_at desc, r.id limit 100 offset page_offset
    ) item;
  elsif kind = 'proposals' then
    select coalesce(jsonb_agg(to_jsonb(item)), '[]'::jsonb) into result from (
      select p.id, p.recipe_id as "recipeId", p.recipe_revision as revision, p.status,
        p.public_matches as "publicMatches"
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
        p.review_detail as "reviewDetail"
      from recipe_book.proposals p where p.status = 'owner_review_pending'
      order by p.created_at, p.id limit 100 offset page_offset
    ) item;
  else
    raise exception using errcode = '22023', message = 'Invalid page kind';
  end if;
  return result;
end $;
create function public.recipe_book_page(kind text, page_offset integer) returns jsonb
language sql set search_path = '' as $ select recipe_book.page(kind,page_offset) $;
revoke all on function recipe_book.page(text,integer), public.recipe_book_page(text,integer) from public,anon,authenticated,service_role;
grant execute on function recipe_book.page(text,integer),public.recipe_book_page(text,integer) to authenticated;

commit;

begin;

-- SEC-02 (#1189): application-level bounds for the private recipe book.
-- Limits are per signed-in member and are checked under the existing
-- per-member advisory lock in write_book, so concurrent writes cannot pass them.
-- Receipt retention is write-bound, not a scheduled deadline: see write_book.
create function recipe_book.max_recipes() returns integer language sql immutable set search_path = '' as $$ select 500 $$;
create function recipe_book.max_proposals() returns integer language sql immutable set search_path = '' as $$ select 1000 $$;
create function recipe_book.max_open_proposals() returns integer language sql immutable set search_path = '' as $$ select 20 $$;
create function recipe_book.receipt_retention() returns interval language sql immutable set search_path = '' as $$ select interval '30 days' $$;
revoke all on function recipe_book.max_recipes(), recipe_book.max_proposals(), recipe_book.max_open_proposals(),
  recipe_book.receipt_retention() from public, anon, authenticated, service_role;

-- Existing receipts start their 30-day retention when this migration runs.
alter table recipe_book.receipts add column created_at timestamptz not null default now();
create index recipe_book_receipts_created_idx on recipe_book.receipts (created_at);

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
  -- SEC-02: idempotency receipts serve only client retries. Retention is tied
  -- to writes: every write first removes this member's receipts older than
  -- 30 days and a bounded batch of anyone's, skipping rows another write holds.
  -- An expired request id is therefore processed as a new request.
  delete from recipe_book.receipts r where r.owner_id = actor and r.created_at < now() - recipe_book.receipt_retention();
  delete from recipe_book.receipts r where (r.owner_id, r.request_id) in (
    select old.owner_id, old.request_id from recipe_book.receipts old
    where old.created_at < now() - recipe_book.receipt_retention()
    order by old.created_at limit 200 for update skip locked);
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
    if (select count(*) from recipe_book.recipes r where r.owner_id = actor) >= recipe_book.max_recipes() then
      raise exception using errcode = '23R01', message = 'Recipe book limit reached';
    end if;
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
      if not exists (select from recipe_book.proposals p where p.recipe_id = recipe.id and p.recipe_revision = recipe.revision) and (
         (select count(*) from recipe_book.proposals p where p.owner_id = actor) >= recipe_book.max_proposals() or
         (select count(*) from recipe_book.proposals p where p.owner_id = actor and p.status in
           ('checking','owner_review_pending','clarification_needed','duplicate_blocked','changes_requested')) >= recipe_book.max_open_proposals()) then
        raise exception using errcode = '23R01', message = 'Recipe book limit reached';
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
  insert into recipe_book.receipts (owner_id,request_id,fingerprint,response,projection_version,created_at)
    values (actor,write_book.request_id,request_hash,result,1,now());
  return result;
end $$;

commit;

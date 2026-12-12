-- Run only after the integration runner resets its disposable local database
-- with the submitter-projection migration excluded. This is not a clean-install
-- test: all fixture rows and receipts are committed before the forward migration.
\set ON_ERROR_STOP on
\set VERBOSITY terse
begin;

do $$
begin
  if exists (select 1 from auth.users) or exists (select 1 from recipe_book.recipes) or
     exists (select 1 from recipe_book.proposals) or exists (select 1 from recipe_book.receipts) or
     exists (select 1 from recipe_book.editorial_users) or
     (select revision from recipe_book.queue_revision where singleton) is distinct from 0 then
    raise exception 'SEC01_UPGRADE_REQUIRES_EMPTY_DISPOSABLE_DATABASE';
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'recipe_book' and
       ((table_name = 'proposals' and column_name = 'public_status') or
        (table_name = 'receipts' and column_name = 'projection_version'))) or
     to_regprocedure('recipe_book.submitter_projection(recipe_book.proposals)') is not null or
     to_regprocedure('recipe_book.legacy_write_projection(jsonb)') is not null or
     to_regprocedure('recipe_book.check_finish_v2(uuid,uuid,bigint,text,text,jsonb,jsonb,text)') is not null or
     to_regprocedure('public.recipe_book_check_finish_v2(uuid,uuid,bigint,text,text,jsonb,jsonb,text)') is not null or
     exists (select 1 from supabase_migrations.schema_migrations where version = '20261212120000') or
     not exists (select 1 from supabase_migrations.schema_migrations where version = '20261207093000') then
    raise exception 'SEC01_UPGRADE_REQUIRES_REAL_PRECEDING_SCHEMA';
  end if;
end $$;

-- Two independent submitters cover every automatic and manual legacy status.
-- A third identity is the editor; each owner must remain unable to see the other.
insert into auth.users (id) values
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000003');
insert into recipe_book.editorial_users values ('10000000-0000-4000-8000-000000000003');

create temporary table sec01_cases as
select owner_id, gen_random_uuid() as recipe_id, gen_random_uuid() as proposal_id,
  gen_random_uuid() as request_id, internal_status, visible_status,
  case when internal_status in ('checking','withdrawn') then '[]'::jsonb
    else '[{"title":"Legacy public match","path":"/recipes/legacy-match/"}]'::jsonb end as legacy_matches
from (values
  ('10000000-0000-4000-8000-000000000001'::uuid),
  ('10000000-0000-4000-8000-000000000002'::uuid)
) owners(owner_id)
cross join (values
  ('checking','checking'),
  ('owner_review_pending','review_pending'),
  ('clarification_needed','review_pending'),
  ('duplicate_blocked','review_pending'),
  ('approved_for_preparation','approved_for_preparation'),
  ('changes_requested','changes_requested'),
  ('rejected','rejected'),
  ('withdrawn','withdrawn')
) statuses(internal_status,visible_status);
grant select on sec01_cases to authenticated;

insert into recipe_book.recipes (id,owner_id,content,updated_at)
select recipe_id, owner_id,
  jsonb_build_object('title','Legacy ' || internal_status,'ingredients','[]'::jsonb,
    'instructions','[]'::jsonb,'notes','Private owner note'), '2026-12-01T10:00:00Z'::timestamptz
from sec01_cases;
insert into recipe_book.proposals (id,recipe_id,owner_id,recipe_revision,snapshot,rights_version,
  rights_confirmed_at,status,library_revision,public_matches,review_detail,actor_id,decided_at,created_at)
select c.proposal_id, c.recipe_id, c.owner_id, 1,
  case when c.internal_status = 'withdrawn' then '{}'::jsonb else r.content - 'notes' end,
  'recipe-proposal-v1', '2026-12-01T10:01:00Z'::timestamptz, c.internal_status,
  case when c.internal_status = 'checking' then null else repeat('7',40) end, c.legacy_matches,
  case when c.internal_status in ('checking','withdrawn') then null
    else jsonb_build_object('privateFixture','editorial evidence','sourceStatus',c.internal_status) end,
  case when c.internal_status in ('approved_for_preparation','changes_requested','rejected')
    then '10000000-0000-4000-8000-000000000003'::uuid else null end,
  case when c.internal_status in ('approved_for_preparation','changes_requested','rejected')
    then '2026-12-01T10:02:00Z'::timestamptz else null end,
  '2026-12-01T10:01:00Z'::timestamptz
from sec01_cases c join recipe_book.recipes r on r.id = c.recipe_id;
update recipe_book.queue_revision set revision = 23 where singleton;

-- Obtain actual old receipts through the old RPC instead of inventing their
-- fingerprints or responses. A second propose request returns the current state.
set local role authenticated;
do $$
declare fixture record; response jsonb; legacy_row jsonb;
begin
  for fixture in select * from sec01_cases loop
    perform set_config('request.jwt.claims', jsonb_build_object('sub',fixture.owner_id,
      'role','authenticated','is_anonymous',false)::text, true);
    if auth.uid() is distinct from fixture.owner_id then
      raise exception 'SEC01_UPGRADE_OWNER_CLAIMS_NOT_APPLIED';
    end if;
    response := public.recipe_book_write('propose',fixture.recipe_id,1,null,fixture.request_id,'recipe-proposal-v1');
    if response is distinct from jsonb_build_object('id',fixture.proposal_id,'revision',1,'status',fixture.internal_status) or
       public.recipe_book_write('propose',fixture.recipe_id,1,null,fixture.request_id,'recipe-proposal-v1')
         is distinct from response then
      raise exception 'SEC01_UPGRADE_OLD_RECEIPT_NOT_REPRODUCED';
    end if;
    select item into legacy_row from jsonb_array_elements(public.recipe_book_read(null)->'proposals') item
      where item->>'id' = fixture.proposal_id::text;
    if legacy_row->>'status' is distinct from fixture.internal_status or
       legacy_row->'publicMatches' is distinct from fixture.legacy_matches then
      raise exception 'SEC01_UPGRADE_OLD_READ_NOT_REPRODUCED';
    end if;
  end loop;
end $$;
reset role;

create temporary table sec01_before as select
  (select jsonb_agg(to_jsonb(r) order by r.id) from recipe_book.recipes r) as recipes,
  (select jsonb_agg(to_jsonb(p) order by p.id) from recipe_book.proposals p) as proposals,
  (select jsonb_agg(to_jsonb(r) order by r.owner_id,r.request_id) from recipe_book.receipts r) as receipts,
  (select jsonb_agg(to_jsonb(e) order by e.user_id) from recipe_book.editorial_users e) as editors,
  (select jsonb_agg(to_jsonb(q) order by q.singleton) from recipe_book.queue_revision q) as queue;
grant select on sec01_before to authenticated;
commit;

-- Apply the exact forward file after old-schema data exists. The runner restores
-- and checks this file before starting psql; no migration history is fabricated.
\ir ../migrations/20261212120000_recipe_book_submitter_projection.sql

begin;
set local role authenticated;
do $$
declare
  actor uuid; fixture record; book jsonb; proposal_page jsonb; proposal_cursor jsonb;
  recipe_page jsonb; recipe_cursor jsonb; visible_list jsonb; expected jsonb; actual jsonb;
begin
  for actor in select distinct owner_id from sec01_cases loop
    perform set_config('request.jwt.claims', jsonb_build_object('sub',actor,
      'role','authenticated','is_anonymous',false)::text, true);
    if current_user <> 'authenticated' or auth.uid() is distinct from actor then
      raise exception 'SEC01_UPGRADE_OWNER_ROLE_NOT_APPLIED';
    end if;
    book := public.recipe_book_read(null);
    proposal_page := public.recipe_book_page('proposals',0);
    proposal_cursor := public.recipe_book_cursor_page('proposals',null);
    recipe_page := public.recipe_book_page('recipes',0);
    recipe_cursor := public.recipe_book_cursor_page('recipes',null);
    if book->>'projectionVersion' is distinct from '1' or book->'isEditor' is distinct from 'false'::jsonb or
       proposal_cursor->>'projectionVersion' is distinct from '1' or
       recipe_cursor->>'projectionVersion' is distinct from '1' or
       proposal_cursor->'nextCursor' is distinct from 'null'::jsonb or
       recipe_cursor->'nextCursor' is distinct from 'null'::jsonb or
       jsonb_array_length(book->'proposals') is distinct from 8 or
       jsonb_array_length(proposal_page) is distinct from 8 or
       jsonb_array_length(proposal_cursor->'items') is distinct from 8 then
      raise exception 'SEC01_UPGRADE_OWNER_RESPONSE_CONTRACT';
    end if;
    foreach visible_list in array array[book->'recipes',recipe_page,recipe_cursor->'items'] loop
      if jsonb_array_length(visible_list) is distinct from 8 or exists (
        select 1 from jsonb_array_elements(visible_list) item where not exists (
          select 1 from sec01_cases c where c.owner_id = actor and c.recipe_id::text = item->>'id')) then
        raise exception 'SEC01_UPGRADE_RECIPE_OWNER_ISOLATION';
      end if;
    end loop;
    for fixture in select * from sec01_cases where owner_id = actor loop
      expected := jsonb_build_object('id',fixture.proposal_id,'recipeId',fixture.recipe_id,
        'revision',1,'status',fixture.visible_status,'publicMatches','[]'::jsonb);
      select item into actual from jsonb_array_elements(book->'proposals') item
        where item->>'id' = fixture.proposal_id::text;
      if actual is distinct from expected then raise exception 'SEC01_UPGRADE_READ_PROJECTION'; end if;
      select item into actual from jsonb_array_elements(proposal_page) item
        where item->>'id' = fixture.proposal_id::text;
      if actual is distinct from expected || '{"projectionVersion":1}'::jsonb then
        raise exception 'SEC01_UPGRADE_OFFSET_PROJECTION';
      end if;
      select item - 'sortAt' into actual from jsonb_array_elements(proposal_cursor->'items') item
        where item->>'id' = fixture.proposal_id::text;
      if actual is distinct from expected then raise exception 'SEC01_UPGRADE_CURSOR_PROJECTION'; end if;
      actual := public.recipe_book_read(fixture.recipe_id);
      if actual->>'id' is distinct from fixture.recipe_id::text or
         actual->>'projectionVersion' is distinct from '1' then
        raise exception 'SEC01_UPGRADE_OWNER_DETAIL';
      end if;

      expected := jsonb_build_object('id',fixture.proposal_id,'revision',1,
        'status',fixture.visible_status,'projectionVersion',1);
      if public.recipe_book_write('propose',fixture.recipe_id,1,null,fixture.request_id,'recipe-proposal-v1')
           is distinct from expected or
         public.recipe_book_write('propose',fixture.recipe_id,1,null,fixture.request_id,'recipe-proposal-v1')
           is distinct from expected then
        raise exception 'SEC01_UPGRADE_LEGACY_RECEIPT_REPLAY';
      end if;
      begin
        perform public.recipe_book_write('propose',fixture.recipe_id,2,null,fixture.request_id,'recipe-proposal-v1');
        raise exception 'SEC01_UPGRADE_CHANGED_FINGERPRINT_ACCEPTED';
      exception when sqlstate '22023' then null;
      end;
    end loop;

    for fixture in select * from sec01_cases where owner_id <> actor loop
      if public.recipe_book_read(fixture.recipe_id) is not null then
        raise exception 'SEC01_UPGRADE_FOREIGN_DETAIL_EXPOSED';
      end if;
      begin
        perform public.recipe_book_write('propose',fixture.recipe_id,1,null,fixture.request_id,'recipe-proposal-v1');
        raise exception 'SEC01_UPGRADE_FOREIGN_RECEIPT_EXPOSED';
      exception when sqlstate '40001' then null;
      end;
    end loop;
    begin
      perform public.recipe_book_editorial(null,null,null);
      raise exception 'SEC01_UPGRADE_EDITORIAL_READ_NOT_AUTHORIZED';
    exception when insufficient_privilege then null;
    end;
    begin
      perform public.recipe_book_page('editorial',0);
      raise exception 'SEC01_UPGRADE_EDITORIAL_OFFSET_NOT_AUTHORIZED';
    exception when insufficient_privilege then null;
    end;
    begin
      perform public.recipe_book_cursor_page('editorial',null);
      raise exception 'SEC01_UPGRADE_EDITORIAL_CURSOR_NOT_AUTHORIZED';
    exception when insufficient_privilege then null;
    end;
    select * into fixture from sec01_cases where owner_id = actor and internal_status = 'owner_review_pending';
    begin
      perform public.recipe_book_editorial(fixture.proposal_id,1,'rejected');
      raise exception 'SEC01_UPGRADE_EDITORIAL_DECISION_NOT_AUTHORIZED';
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

-- The authorized editor still receives the original pending rows and internal
-- review evidence through all existing editorial read surfaces.
do $$
declare fixture record; book jsonb; queue jsonb; paged jsonb; cursored jsonb; original jsonb; expected jsonb; actual jsonb;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated","is_anonymous":false}', true);
  book := public.recipe_book_read(null);
  queue := public.recipe_book_editorial(null,null,null);
  paged := public.recipe_book_page('editorial',0);
  cursored := public.recipe_book_cursor_page('editorial',null);
  if book->'isEditor' is distinct from 'true'::jsonb or book->'recipes' is distinct from '[]'::jsonb or
     book->'proposals' is distinct from '[]'::jsonb or
     jsonb_array_length(queue) is distinct from 2 or jsonb_array_length(paged) is distinct from 2 or
     jsonb_array_length(cursored->'items') is distinct from 2 or
     cursored->>'projectionVersion' is distinct from '1' or cursored->'nextCursor' is distinct from 'null'::jsonb then
    raise exception 'SEC01_UPGRADE_EDITORIAL_QUEUE_CONTRACT';
  end if;
  for fixture in select * from sec01_cases where internal_status = 'owner_review_pending' loop
    select item into original from sec01_before b, jsonb_array_elements(b.proposals) item
      where item->>'id' = fixture.proposal_id::text;
    expected := jsonb_build_object('id',fixture.proposal_id,'revision',1,'snapshot',original->'snapshot',
      'status','owner_review_pending','rightsVersion',original->'rights_version',
      'libraryRevision',original->'library_revision','reviewDetail',original->'review_detail');
    select item into actual from jsonb_array_elements(queue) item where item->>'id' = fixture.proposal_id::text;
    if actual is distinct from expected then raise exception 'SEC01_UPGRADE_EDITORIAL_EVIDENCE'; end if;
    select item into actual from jsonb_array_elements(paged) item where item->>'id' = fixture.proposal_id::text;
    if actual is distinct from expected || '{"projectionVersion":1}'::jsonb then
      raise exception 'SEC01_UPGRADE_EDITORIAL_OFFSET_EVIDENCE';
    end if;
    select item - 'sortAt' into actual from jsonb_array_elements(cursored->'items') item
      where item->>'id' = fixture.proposal_id::text;
    if actual is distinct from expected then raise exception 'SEC01_UPGRADE_EDITORIAL_CURSOR_EVIDENCE'; end if;
  end loop;
end $$;
reset role;

-- Full before/after equality includes owner IDs, snapshots, machine statuses,
-- manual decisions and their actors/timestamps, and each receipt's raw response
-- and fingerprint. Only the two new columns may differ from the committed rows.
do $$
begin
  if exists (select 1 from recipe_book.proposals where public_status is not null) or
     exists (select 1 from recipe_book.receipts where projection_version is distinct from 0) or
     (select jsonb_agg(to_jsonb(r) order by r.id) from recipe_book.recipes r)
       is distinct from (select recipes from sec01_before) or
     (select jsonb_agg(to_jsonb(p) - 'public_status' order by p.id) from recipe_book.proposals p)
       is distinct from (select proposals from sec01_before) or
     (select jsonb_agg(to_jsonb(r) - 'projection_version' order by r.owner_id,r.request_id) from recipe_book.receipts r)
       is distinct from (select receipts from sec01_before) or
     (select jsonb_agg(to_jsonb(e) order by e.user_id) from recipe_book.editorial_users e)
       is distinct from (select editors from sec01_before) or
     (select jsonb_agg(to_jsonb(q) order by q.singleton) from recipe_book.queue_revision q)
       is distinct from (select queue from sec01_before) then
    raise exception 'SEC01_UPGRADE_CHANGED_ORIGINAL_EVIDENCE_OR_OWNERSHIP';
  end if;
end $$;
rollback;
\echo PASS: recipe-book preexisting-schema upgrade, owner projections, legacy receipts and preserved editorial state

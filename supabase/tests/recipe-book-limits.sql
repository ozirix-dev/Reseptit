-- SEC-02 (#1189). Run with psql -X -f on an empty, migrated, disposable database.
-- Everything runs in one transaction that is rolled back and verified.
\set ON_ERROR_STOP on
\set VERBOSITY terse
begin;

do $$
begin
  if exists (select 1 from auth.users) or exists (select 1 from recipe_book.receipts) then
    raise exception 'SEC02_LIMITS_REQUIRES_EMPTY_DATABASE';
  end if;
end $$;

insert into auth.users (id) values
  ('20000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002');

-- Member 1 is one recipe below the limit; member 2 has old and fresh receipts.
insert into recipe_book.recipes (owner_id, content)
select '20000000-0000-4000-8000-000000000001',
  jsonb_build_object('title','Raja ' || n,'ingredients','[]'::jsonb,'instructions','[]'::jsonb)
from generate_series(1, recipe_book.max_recipes() - 1) n;
insert into recipe_book.receipts (owner_id, request_id, fingerprint, response, projection_version, created_at) values
  ('20000000-0000-4000-8000-000000000002', gen_random_uuid(), '\x00', '{}', 1, now() - interval '31 days'),
  ('20000000-0000-4000-8000-000000000002', gen_random_uuid(), '\x00', '{}', 1, now() - interval '29 days');

create temporary table sec02_result (step text primary key, value jsonb);

do $$ begin perform set_config('request.jwt.claims',
  '{"sub":"20000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":false}', true); end $$;

-- The last recipe within the limit succeeds; the next one is rejected.
insert into sec02_result select 'last', public.recipe_book_write('create', null, null,
  '{"title":"Viimeinen","ingredients":[],"instructions":[]}', gen_random_uuid(), null);
do $$
begin
  perform public.recipe_book_write('create', null, null,
    '{"title":"Liikaa","ingredients":[],"instructions":[]}', gen_random_uuid(), null);
  raise exception 'SEC02_RECIPE_LIMIT_NOT_ENFORCED';
exception when sqlstate '23R01' then null;
end $$;

-- Updating an existing recipe remains possible at the limit.
do $$
declare created jsonb := (select value from sec02_result where step = 'last');
begin
  perform public.recipe_book_write('update', (created->>'id')::uuid, (created->>'revision')::integer,
    '{"title":"Viimeinen, muokattu","ingredients":[],"instructions":[]}', gen_random_uuid(), null);
end $$;

-- Open proposals: the limit-th succeeds, the next is rejected, an existing one is idempotent.
do $$
declare
  recipe record;
  n integer := 0;
  first_recipe uuid;
  first_revision integer;
begin
  for recipe in select id, revision from recipe_book.recipes order by updated_at desc, id limit recipe_book.max_open_proposals() + 1 loop
    n := n + 1;
    if n = 1 then first_recipe := recipe.id; first_revision := recipe.revision; end if;
    if n <= recipe_book.max_open_proposals() then
      perform public.recipe_book_write('propose', recipe.id, recipe.revision, null, gen_random_uuid(), 'recipe-proposal-v1');
    else
      begin
        perform public.recipe_book_write('propose', recipe.id, recipe.revision, null, gen_random_uuid(), 'recipe-proposal-v1');
        raise exception 'SEC02_OPEN_PROPOSAL_LIMIT_NOT_ENFORCED';
      exception when sqlstate '23R01' then null;
      end;
    end if;
  end loop;
  -- Re-proposing the same revision returns the existing proposal, not a limit error.
  perform public.recipe_book_write('propose', first_recipe, first_revision, null, gen_random_uuid(), 'recipe-proposal-v1');
end $$;

-- Withdrawing one proposal frees an open slot.
do $$
declare p record; result jsonb;
begin
  select id, recipe_revision into p from recipe_book.proposals order by created_at, id limit 1;
  perform public.recipe_book_write('withdraw', p.id, p.recipe_revision, null, gen_random_uuid(), null);
  select r.id, r.revision into p from recipe_book.recipes r
    where not exists (select 1 from recipe_book.proposals q where q.recipe_id = r.id) order by r.id limit 1;
  result := public.recipe_book_write('propose', p.id, p.revision, null, gen_random_uuid(), 'recipe-proposal-v1');
  if result->>'status' is null then raise exception 'SEC02_FREED_SLOT_NOT_USABLE'; end if;
end $$;


-- Total proposals: withdrawn rows still count. Fill member 1 up to the total
-- with withdrawn history; a new proposal is rejected although few are open,
-- and deleting the recipe that holds the history frees the total again.
do $$
declare holder uuid; fresh record; open_count integer; p record;
begin
  -- Free one open slot first, so only the total limit can reject below.
  select id, recipe_revision into p from recipe_book.proposals where status <> 'withdrawn' order by created_at, id limit 1;
  perform public.recipe_book_write('withdraw', p.id, p.recipe_revision, null, gen_random_uuid(), null);
  select r.id into holder from recipe_book.recipes r order by r.id desc limit 1;
  insert into recipe_book.proposals (recipe_id, owner_id, recipe_revision, snapshot, rights_version, status)
  select holder, '20000000-0000-4000-8000-000000000001', 100000 + n, '{}', 'recipe-proposal-v1', 'withdrawn'
  from generate_series(1, recipe_book.max_proposals() -
    (select count(*)::integer from recipe_book.proposals where owner_id = '20000000-0000-4000-8000-000000000001')) n;
  select count(*) into open_count from recipe_book.proposals where status <> 'withdrawn';
  if open_count >= recipe_book.max_open_proposals() then raise exception 'SEC02_TOTAL_FIXTURE_HAS_NO_OPEN_SLOT'; end if;
  select r.id, r.revision into fresh from recipe_book.recipes r
    where r.id <> holder and not exists (select 1 from recipe_book.proposals q where q.recipe_id = r.id) order by r.id limit 1;
  begin
    perform public.recipe_book_write('propose', fresh.id, fresh.revision, null, gen_random_uuid(), 'recipe-proposal-v1');
    raise exception 'SEC02_TOTAL_PROPOSAL_LIMIT_NOT_ENFORCED';
  exception when sqlstate '23R01' then null;
  end;
  perform public.recipe_book_write('delete', holder, (select revision from recipe_book.recipes where id = holder), null, gen_random_uuid(), null);
  perform public.recipe_book_write('propose', fresh.id, fresh.revision, null, gen_random_uuid(), 'recipe-proposal-v1');
end $$;

-- Every write expired member 2's 31-day receipt and kept the 29-day receipt.
do $$
begin
  if exists (select 1 from recipe_book.receipts where created_at < now() - recipe_book.receipt_retention()) then
    raise exception 'SEC02_EXPIRED_RECEIPT_RETAINED';
  end if;
  if not exists (select 1 from recipe_book.receipts where owner_id = '20000000-0000-4000-8000-000000000002') then
    raise exception 'SEC02_FRESH_RECEIPT_REMOVED';
  end if;
  if exists (select 1 from recipe_book.receipts where created_at is null) then
    raise exception 'SEC02_RECEIPT_WITHOUT_TIMESTAMP';
  end if;
end $$;

-- Member 1's own expired receipt is removed by member 1's next write even
-- when 250 older receipts of member 2 fill the bounded global batch, and that
-- expired request id is then processed as a new request.
do $$
declare
  stale uuid := gen_random_uuid();
  created jsonb;
begin
  insert into recipe_book.receipts (owner_id, request_id, fingerprint, response, projection_version, created_at)
  select '20000000-0000-4000-8000-000000000002', gen_random_uuid(), '\x00', '{}', 1, now() - interval '40 days'
  from generate_series(1, 250);
  insert into recipe_book.receipts (owner_id, request_id, fingerprint, response, projection_version, created_at)
  values ('20000000-0000-4000-8000-000000000001', stale, '\x01', '{"id":"stale"}', 1, now() - interval '31 days');
  created := public.recipe_book_write('update',
    (select id from recipe_book.recipes order by updated_at desc, id limit 1),
    (select revision from recipe_book.recipes order by updated_at desc, id limit 1),
    '{"title":"Oma kuitti","ingredients":[],"instructions":[]}', gen_random_uuid(), null);
  if exists (select 1 from recipe_book.receipts where request_id = stale) then
    raise exception 'SEC02_OWN_EXPIRED_RECEIPT_RETAINED';
  end if;
  if (select count(*) from recipe_book.receipts where owner_id = '20000000-0000-4000-8000-000000000002'
      and created_at < now() - recipe_book.receipt_retention()) <> 50 then
    raise exception 'SEC02_GLOBAL_BATCH_NOT_BOUNDED_TO_200';
  end if;
  created := public.recipe_book_write('create', null, null,
    '{"title":"Vanhentunut tunniste","ingredients":[],"instructions":[]}', stale, null);
  if created->>'id' is null or created->>'id' = 'stale' then
    raise exception 'SEC02_EXPIRED_REQUEST_ID_REPLAYED';
  end if;
end $$;

rollback;

do $$
begin
  if exists (select 1 from auth.users) or exists (select 1 from recipe_book.recipes) or
     exists (select 1 from recipe_book.proposals) or exists (select 1 from recipe_book.receipts) then
    raise exception 'SEC02_ROLLBACK_INCOMPLETE';
  end if;
end $$;
\echo 'PASS: recipe-book member limits, idempotent proposals at the limit and 30-day receipt retention'

-- Run with psql -X -f on an empty, disposable database after applying the migrations.
\set ON_ERROR_STOP on
begin;

do $$
declare
  fixture_owner uuid := gen_random_uuid();
  fixture_recipe uuid := gen_random_uuid();
  fixture_proposal uuid := gen_random_uuid();
  fixture_content jsonb := '{"title":"Test recipe","ingredients":[],"instructions":[],"servings":null,"sourceUrl":null,"notes":""}';
  original_proposal jsonb;
  supplied_revision bigint;
begin
  if exists (select 1 from auth.users) or
     (select revision from recipe_book.queue_revision where singleton) is distinct from 0 then
    raise exception 'This fixture requires an empty database with the initial queue revision';
  end if;

  insert into auth.users (id) values (fixture_owner);
  insert into recipe_book.recipes (id, owner_id, content) values (fixture_recipe, fixture_owner, fixture_content);
  insert into recipe_book.proposals as p (id, recipe_id, owner_id, recipe_revision, snapshot, rights_version)
    values (fixture_proposal, fixture_recipe, fixture_owner, 1, fixture_content - 'notes', 'recipe-proposal-v1')
    returning to_jsonb(p) into original_proposal;

  delete from recipe_book.queue_revision where singleton;
  foreach supplied_revision in array array[0, null]::bigint[] loop
    if public.recipe_book_check_finish_v2(fixture_proposal, fixture_owner, supplied_revision,
        'owner_review_pending', repeat('7', 40), '[]', '{}', 'review_pending') is distinct from false then
      raise exception 'A missing queue revision must reject completion';
    end if;
    if exists (select 1 from recipe_book.queue_revision) or
       (select to_jsonb(p) from recipe_book.proposals p where id = fixture_proposal) is distinct from original_proposal then
      raise exception 'A rejected completion changed fixture state';
    end if;
  end loop;
end $$;

rollback;

do $$
begin
  if exists (select 1 from auth.users) or exists (select 1 from recipe_book.recipes) or
     exists (select 1 from recipe_book.proposals) or
     (select revision from recipe_book.queue_revision where singleton) is distinct from 0 then
    raise exception 'Rollback did not restore the empty database and initial queue revision';
  end if;
end $$;

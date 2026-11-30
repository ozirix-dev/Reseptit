begin;
-- Forward-only fix for environments that already applied the original pilot migration.
-- Keep the editorial SECURITY DEFINER and its existing authorization logic intact.
create or replace function recipe_book.editorial(proposal_id uuid, expected_revision integer, decision text) returns jsonb
language plpgsql security definer set search_path = ''
as $
declare actor uuid := recipe_book.member(); result jsonb;
begin
  perform recipe_book.no_store();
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
commit;

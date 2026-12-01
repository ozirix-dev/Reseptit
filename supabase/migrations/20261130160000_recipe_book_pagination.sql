begin;
-- Explicitly paged, owner-scoped access. Keep the original read RPC compatible.
create function recipe_book.page(kind text, page_offset integer) returns jsonb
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
end $$;
create function public.recipe_book_page(kind text, page_offset integer) returns jsonb
language sql set search_path = '' as $$ select recipe_book.page(kind,page_offset) $$;
revoke all on function recipe_book.page(text,integer), public.recipe_book_page(text,integer) from public,anon,authenticated,service_role;
grant execute on function recipe_book.page(text,integer),public.recipe_book_page(text,integer) to authenticated;

commit;

begin;
-- Keyset pagination for mutable private recipe-book lists.
-- The old offset RPC is retained for compatibility but is not used by the UI.
create function recipe_book.cursor_page(kind text, after_cursor jsonb default null) returns jsonb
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
      or not (after_cursor ? 'at' and after_cursor ? 'id')
      or (select count(*) from jsonb_object_keys(after_cursor)) <> 2
      or jsonb_typeof(after_cursor->'at') <> 'string'
      or jsonb_typeof(after_cursor->'id') <> 'string' then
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
    select coalesce(jsonb_agg(to_jsonb(item)), '[]'::jsonb) into rows from (
      select r.id, r.revision, r.content->>'title' as title,
        r.updated_at as "updatedAt", r.updated_at as "sortAt"
      from recipe_book.recipes r
      where r.owner_id = actor and (after_cursor is null or
        r.updated_at < cursor_at or (r.updated_at = cursor_at and r.id > cursor_id))
      order by r.updated_at desc, r.id asc limit 101
    ) item;
  elsif kind = 'proposals' then
    select coalesce(jsonb_agg(to_jsonb(item)), '[]'::jsonb) into rows from (
      select p.id, p.recipe_id as "recipeId", p.recipe_revision as revision, p.status,
        p.public_matches as "publicMatches", p.created_at as "sortAt"
      from recipe_book.proposals p
      where p.owner_id = actor and (after_cursor is null or
        p.created_at < cursor_at or (p.created_at = cursor_at and p.id > cursor_id))
      order by p.created_at desc, p.id asc limit 101
    ) item;
  else
    if not exists (select from recipe_book.editorial_users e where e.user_id = actor) then
      raise exception using errcode = '42501', message = 'Editorial access required';
    end if;
    select coalesce(jsonb_agg(to_jsonb(item)), '[]'::jsonb) into rows from (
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
    next_cursor := jsonb_build_object('at',last_row->>'sortAt','id',last_row->>'id');
    rows := rows - 100;
  end if;
  return jsonb_build_object('items',rows,'nextCursor',next_cursor);
end $$;

create function public.recipe_book_cursor_page(kind text, after_cursor jsonb default null) returns jsonb
language sql set search_path = '' as $$
  select recipe_book.cursor_page(kind, after_cursor)
$$;
revoke all on function recipe_book.cursor_page(text,jsonb),
  public.recipe_book_cursor_page(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function recipe_book.cursor_page(text,jsonb),
  public.recipe_book_cursor_page(text,jsonb) to authenticated;
commit;

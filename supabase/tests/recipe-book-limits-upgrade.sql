-- SEC-02 (#1189). Run only after recipe-book-projection-upgrade.sql has committed
-- its legacy rows and the limits migration has been applied on top of them.
\set ON_ERROR_STOP on
\set VERBOSITY terse
do $$
declare fn regprocedure := 'recipe_book.write_book(text,uuid,integer,jsonb,uuid,text)';
begin
  if not exists (select 1 from recipe_book.receipts) or not exists (select 1 from recipe_book.proposals) then
    raise exception 'SEC02_UPGRADE_REQUIRES_LEGACY_ROWS';
  end if;
  if exists (select 1 from recipe_book.receipts where created_at is null or created_at < now() - interval '1 hour') then
    raise exception 'SEC02_UPGRADE_RECEIPT_RETENTION_NOT_STARTED_AT_MIGRATION';
  end if;
  if to_regclass('recipe_book.recipe_book_receipts_created_idx') is null then
    raise exception 'SEC02_UPGRADE_RECEIPT_INDEX_MISSING';
  end if;
  if recipe_book.max_recipes() <> 500 or recipe_book.max_proposals() <> 1000 or
     recipe_book.max_open_proposals() <> 20 or recipe_book.receipt_retention() <> interval '30 days' then
    raise exception 'SEC02_UPGRADE_UNEXPECTED_LIMITS';
  end if;
  if (select prosrc from pg_proc where oid = fn) not like '%Recipe book limit reached%' or
     (select prosrc from pg_proc where oid = fn) not like '%recipe_book.submitter_projection(proposal)%' or
     not (select prosecdef from pg_proc where oid = fn) then
    raise exception 'SEC02_UPGRADE_WRITE_BOOK_NOT_REPLACED';
  end if;
  if not has_function_privilege('authenticated', fn, 'execute') or has_function_privilege('anon', fn, 'execute') or
     has_function_privilege('authenticated', 'recipe_book.max_recipes()', 'execute') then
    raise exception 'SEC02_UPGRADE_PRIVILEGES_CHANGED';
  end if;
end $$;
\echo 'PASS: recipe-book limits upgrade over committed legacy receipts and proposals'

begin;

create or replace function recipe_book.check_finish(proposal_id uuid, submitter uuid, queue_revision bigint, assessment text,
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
  if actual_revision is null or actual_revision is distinct from queue_revision then
    return false;
  end if;
  update recipe_book.proposals p set status = assessment, library_revision = corpus_revision,
    public_matches = check_finish.public_matches, review_detail = check_finish.review_detail where p.id = proposal_id;
  if assessment = 'owner_review_pending' then update recipe_book.queue_revision set revision = revision + 1 where singleton; end if;
  return true;
end $$;

commit;

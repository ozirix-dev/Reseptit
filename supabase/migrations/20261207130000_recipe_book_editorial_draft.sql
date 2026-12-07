begin;

-- Private editorial work only. Public recipe sources and publication queues never read this table.
create table recipe_book.editorial_drafts (
  proposal_id uuid primary key references recipe_book.proposals(id) on delete cascade,
  draft_id uuid not null unique default gen_random_uuid(),
  receipt_sha256 text not null,
  identity jsonb,
  content jsonb not null check (
    content->>'status' is not distinct from 'draft' and content->>'language' is not distinct from 'fi'
  )
);
alter table recipe_book.editorial_drafts enable row level security;
revoke all on recipe_book.editorial_drafts from public, anon, authenticated, service_role;

create function recipe_book.handoff(action text, proposal_id uuid, expected_revision integer,
  expected_rights text, expected_receipt_sha256 text, expected_snapshot_sha256 text default null, editorial_identity jsonb default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := recipe_book.member();
  proposal recipe_book.proposals%rowtype;
  saved recipe_book.editorial_drafts%rowtype;
  snapshot_sha text;
  receipt_sha text;
  binding jsonb;
  draft jsonb;
begin
  perform recipe_book.no_store();
  perform 1 from recipe_book.editorial_users where user_id = actor for share;
  if not found then raise exception using errcode = '42501', message = 'Editorial access required'; end if;
  if action is null or action not in ('inspect','prepare') or
     (action = 'inspect' and (expected_receipt_sha256 is not null or expected_snapshot_sha256 is not null or editorial_identity is not null)) then
    raise exception using errcode = '22023', message = 'Invalid draft operation';
  end if;

  -- Serialize with a concurrent withdrawal as well as another preparation of this proposal.
  select p.* into proposal from recipe_book.proposals p
    where p.id = proposal_id and p.status = 'approved_for_preparation'
      and p.recipe_revision = expected_revision and p.rights_version = expected_rights
      and p.rights_version = 'recipe-proposal-v1' for update;
  if not found then raise exception using errcode = 'PT409', message = 'Submission no longer available'; end if;
  if not recipe_book.valid_content(proposal.snapshot) or proposal.snapshot ? 'notes' then
    raise exception using errcode = '22023', message = 'Invalid editorial snapshot';
  end if;

  -- v1 uses PostgreSQL jsonb::text encoded as UTF-8. Inspect provides both digests to the editor.
  snapshot_sha := encode(sha256(convert_to(proposal.snapshot::text,'UTF8')),'hex');
  receipt_sha := encode(sha256(convert_to(jsonb_build_array('recipe-handoff-v1', proposal.id,
    proposal.recipe_revision, proposal.rights_version, snapshot_sha)::text,'UTF8')),'hex');
  binding := jsonb_build_object('proposalId',proposal.id,'revision',proposal.recipe_revision,
    'rightsVersion',proposal.rights_version,'snapshotSha256',snapshot_sha,'receiptSha256',receipt_sha);
  if action = 'inspect' then return binding; end if;
  if expected_receipt_sha256 is distinct from receipt_sha or expected_snapshot_sha256 is distinct from snapshot_sha then
    raise exception using errcode = 'PT409', message = 'Draft receipt does not match';
  end if;

  if editorial_identity is not null and (
    jsonb_typeof(editorial_identity) is distinct from 'object' or
    jsonb_typeof(editorial_identity->'recipe_id') is distinct from 'string' or
    jsonb_typeof(editorial_identity->'url_slug') is distinct from 'string' or
    jsonb_typeof(editorial_identity->'category') is distinct from 'string' or
    editorial_identity - array['recipe_id','url_slug','category'] <> '{}'::jsonb or
    editorial_identity->>'recipe_id' !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or
    editorial_identity->>'url_slug' !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or
    editorial_identity->>'category' not in ('alkuruoka','paaruoka','jalkiruoka','leivonnainen','aamupala','valipala')
  ) then raise exception using errcode = '22023', message = 'Invalid editorial identity'; end if;
  draft := jsonb_build_object('status','draft','language','fi','title',proposal.snapshot->'title',
    'ingredients',proposal.snapshot->'ingredients','instructions',proposal.snapshot->'instructions',
    'servings',proposal.snapshot->'servings','sourceUrl',proposal.snapshot->'sourceUrl');
  select d.* into saved from recipe_book.editorial_drafts d where d.proposal_id = proposal.id for update;
  if not found then
    insert into recipe_book.editorial_drafts (proposal_id,receipt_sha256,identity,content)
      values (proposal.id,receipt_sha,editorial_identity,draft) returning * into saved;
  elsif saved.receipt_sha256 is distinct from receipt_sha or saved.content is distinct from draft or
        (saved.identity is not null and editorial_identity is not null and saved.identity <> editorial_identity) then
    raise exception using errcode = 'PT409', message = 'Editorial draft has changed';
  elsif saved.identity is null and editorial_identity is not null then
    update recipe_book.editorial_drafts d set identity = editorial_identity where d.proposal_id = proposal.id
      returning * into saved;
  end if;
  return jsonb_build_object('receipt',binding,'draftId',saved.draft_id,'identity',saved.identity,'draft',saved.content);
end $$;

create function public.recipe_book_handoff(action text, proposal_id uuid, expected_revision integer,
  expected_rights text, expected_receipt_sha256 text, expected_snapshot_sha256 text default null, editorial_identity jsonb default null) returns jsonb
language sql set search_path = ''
as $$ select recipe_book.handoff(action,proposal_id,expected_revision,expected_rights,expected_receipt_sha256,expected_snapshot_sha256,editorial_identity) $$;

-- Discard the private handoff when its approval or binding is lost, including on withdrawal.
create function recipe_book.invalidate_editorial_draft() returns trigger
language plpgsql set search_path = ''
as $$
begin
  delete from recipe_book.editorial_drafts where proposal_id = new.id;
  return null;
end $$;
create trigger invalidate_editorial_draft after update of status,snapshot,rights_version,recipe_revision on recipe_book.proposals
for each row when (old.status = 'approved_for_preparation' and
  (new.status <> old.status or new.snapshot is distinct from old.snapshot or
   new.rights_version <> old.rights_version or new.recipe_revision <> old.recipe_revision))
execute function recipe_book.invalidate_editorial_draft();

revoke all on function recipe_book.invalidate_editorial_draft(),
  recipe_book.handoff(text,uuid,integer,text,text,text,jsonb),public.recipe_book_handoff(text,uuid,integer,text,text,text,jsonb)
  from public,anon,authenticated,service_role;
grant execute on function recipe_book.handoff(text,uuid,integer,text,text,text,jsonb),
  public.recipe_book_handoff(text,uuid,integer,text,text,text,jsonb) to authenticated;

commit;

// Synthetic Auth/PostgREST integration, called on the disposable stack by recipe-book-local-test.mjs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { makeBookClient } from '../../site/src/features/recipe-book/recipe-book-client.ts';
import { parseMarkdown } from '../../site/src/content/markdown.ts';
import { recipeFrontmatterSchema } from '../../site/src/content/schema.ts';
import { collectCandidates } from '../../site/scripts/recipe-publish-prepare.mjs';
import { preparePrivateRecipeDraft } from '../../site/scripts/prepare-private-recipe-draft.mjs';

export async function testEditorialHandoff({ api, publishable, author, editor, rpc, write, privileged }) {
  const client = makeBookClient({ url: api, key: publishable });
  const token = editor.access_token;
  const identity = { recipe_id: 'synthetic-lentils', url_slug: 'synthetic-lentils', category: 'paaruoka' };
  const content = {
    title: 'Koelinssit – ซุปถั่ว', ingredients: [{ item: 'ถั่ว\u200bเลนทิล', unit: 'g', amount: null }, { item: 'suola', unit: 'g', amount: 0 }],
    instructions: ['Kypsennä linssit pehmeiksi.', 'ต้มถั่วให้นุ่ม'], servings: 2, sourceUrl: 'https://example.test/private-fixture',
    notes: 'Only the synthetic author may see this note.',
  };
  const rightsVersion = 'recipe-proposal-v1';
  const unavailable = error => error.status === 409 && error.code === 'PT409';

  // Parameterized psql is confined to this suite's own fixture and the fixed local test database.
  function fixtureQuery(proposalId, sql) {
    return execFileSync('psql', ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-v', 'id=' + proposalId], {
      input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, PGHOST: '127.0.0.1', PGPORT: '58522', PGUSER: 'postgres', PGDATABASE: 'postgres', PGPASSWORD: 'postgres' },
    }).trim();
  }
  async function submit(value) {
    const recipe = (await rpc('write', write('create', null, null, value), author)).result;
    const proposal = (await rpc('write', write('propose', recipe.id, 1, null, undefined, rightsVersion), author)).result;
    const version = { id: proposal.id, revision: 1, rightsVersion };
    await assert.rejects(client.inspectHandoff(token, version), unavailable);
    const args = { proposal_id: proposal.id, submitter: author.user.id };
    const input = (await privileged('check_input', args)).result;
    assert.equal((await privileged('check_finish', { ...args, queue_revision: input.queueRevision,
      assessment: 'owner_review_pending', corpus_revision: '7'.repeat(40), public_matches: [], review_detail: {} })).result, true);
    await assert.rejects(client.inspectHandoff(token, version), unavailable);
    return { recipe, version };
  }

  const first = await submit(content);
  const { recipe, version } = first;
  await rpc('write', write('update', recipe.id, 1, { ...content, title: 'A later private version' }), author);
  await client.decide(token, version, 'approved_for_preparation');
  const receipt = await client.inspectHandoff(token, version);
  assert.deepEqual(Object.keys(receipt).sort(), ['proposalId','receiptSha256','revision','rightsVersion','snapshotSha256']);
  assert.match(receipt.receiptSha256, /^[a-f0-9]{64}$/);
  assert.match(receipt.snapshotSha256, /^[a-f0-9]{64}$/);
  assert.equal(receipt.proposalId, version.id);
  assert.equal(receipt.revision, 1);
  assert.equal(receipt.rightsVersion, rightsVersion);
  await assert.rejects(client.inspectHandoff(author.access_token, version), error => error.status === 403);
  await assert.rejects(client.inspectHandoff(null, version), error => [401,403,404].includes(error.status));
  await assert.rejects(client.prepareHandoff(author.access_token, receipt, identity), error => error.status === 403);
  for (const invalid of [{ revision: 2 }, { rightsVersion: 'unconfirmed' },
    { receiptSha256: '0'.repeat(64) }, { snapshotSha256: '0'.repeat(64) }]) {
    await assert.rejects(client.prepareHandoff(token, { ...receipt, ...invalid }, identity), unavailable);
  }
  const count = () => fixtureQuery(version.id, "select count(*) from recipe_book.editorial_drafts where proposal_id = :'id'::uuid;");
  assert.equal(count(), '0');

  const [prepared, replay] = await Promise.all(Array.from({ length: 2 }, () =>
    preparePrivateRecipeDraft(client, token, receipt, identity)));
  assert.deepEqual(prepared, replay);
  assert.equal(count(), '1');
  assert.deepEqual(prepared.handoff.receipt, receipt);
  const readback = await rpc('handoff', { action: 'prepare', proposal_id: version.id, expected_revision: version.revision,
    expected_rights: rightsVersion, expected_receipt_sha256: receipt.receiptSha256,
    expected_snapshot_sha256: receipt.snapshotSha256 }, editor);
  assert.deepEqual(readback.result, prepared.handoff);
  assert.match(readback.cache ?? '', /private.*no-store/i);
  assert.equal(prepared.handoff.draft.title, content.title);
  assert.deepEqual(Object.keys(prepared.handoff.draft).sort(), ['ingredients','instructions','language','servings','sourceUrl','status','title']);
  assert.equal(prepared.handoff.draft.sourceUrl, content.sourceUrl);
  assert.deepEqual(prepared.missing, []);
  const parsed = parseMarkdown(prepared.source);
  const data = recipeFrontmatterSchema.parse(parsed.data);
  assert.equal(data.status, 'draft');
  assert.equal(data.language, 'fi');
  assert.equal(data.servings, 2);
  assert.equal(data.title, content.title);
  assert.deepEqual(data.ingredients, content.ingredients);
  assert.ok(parsed.content.includes(content.instructions[1]));
  assert.deepEqual(data.ingredients.map(row => row.amount), [null,0]);
  assert.ok([data.carbs_net_per_serving_g,data.carbs_total_per_serving_g,data.protein_per_serving_g,data.fat_per_serving_g].every(v => v === null));
  assert.ok(!('image' in data) && !('diet_class' in data));
  assert.ok(parsed.content.includes('## Valmistus'));
  for (const privateValue of [content.notes, content.sourceUrl, author.user.id, version.id, receipt.receiptSha256, receipt.snapshotSha256, prepared.handoff.draftId]) {
    assert.ok(!prepared.source.includes(privateValue) && !JSON.stringify(prepared.review).includes(privateValue));
  }
  assert.equal(prepared.review.decision, 'hold');
  assert.ok(Object.values(prepared.review.checks).every(check => check.status === 'pending'));
  assert.equal(prepared.review.origin.kind, null);
  const batch = collectCandidates([{ file: prepared.review.source_path, read: () => prepared.source }]);
  assert.deepEqual(batch.excluded, [prepared.review.source_path]);
  assert.equal(batch.groups[0].published.length, 0);
  await assert.rejects(client.prepareHandoff(token, receipt, { ...identity, recipe_id: 'other-recipe' }), unavailable);

  // A private human correction must survive a replay untouched.
  fixtureQuery(version.id, "update recipe_book.editorial_drafts set content = jsonb_set(content,'{title}',to_jsonb('Edited by the desk'::text)) where proposal_id = :'id'::uuid;");
  await assert.rejects(preparePrivateRecipeDraft(client, token, receipt, identity), unavailable);
  assert.equal(fixtureQuery(version.id, "select content->>'title' from recipe_book.editorial_drafts where proposal_id = :'id'::uuid;"), 'Edited by the desk');
  await rpc('write', write('withdraw', version.id, 1, null), author);
  await assert.rejects(preparePrivateRecipeDraft(client, token, receipt, identity), unavailable);
  assert.equal(count(), '0');

  const incomplete = await submit({ ...content, servings: null, ingredients: [], instructions: [] });
  await client.decide(token, incomplete.version, 'approved_for_preparation');
  const partialReceipt = await client.inspectHandoff(token, incomplete.version);
  const partial = await preparePrivateRecipeDraft(client, token, partialReceipt);
  assert.deepEqual(partial.missing, ['identity','servings','ingredients','instructions']);
  assert.equal(partial.source, null);
  assert.equal(partial.review, null);
  assert.equal(partial.handoff.draft.servings, null);
  await rpc('write', write('delete', incomplete.recipe.id, 1, null), author);
  assert.equal(fixtureQuery(incomplete.version.id, "select count(*) from recipe_book.editorial_drafts where proposal_id = :'id'::uuid;"), '0');

  // Visible siblings do not make a blank item or step complete. Keep the exact private text for the desk.
  const blankText = { ...content, title: '\t\u00a0', ingredients: [content.ingredients[0], { ...content.ingredients[1], item: '\u200b' }],
    instructions: [content.instructions[0], '\u0085\ufe0f\u0007'] };
  const blank = await submit(blankText);
  await client.decide(token, blank.version, 'approved_for_preparation');
  const blankReceipt = await client.inspectHandoff(token, blank.version);
  const held = await preparePrivateRecipeDraft(client, token, blankReceipt, identity);
  assert.deepEqual(held.missing, ['title','ingredients','instructions']);
  assert.equal(held.source, null);
  assert.equal(held.review, null);
  assert.equal(held.handoff.draft.title, blankText.title);
  assert.deepEqual(held.handoff.draft.ingredients, blankText.ingredients);
  assert.deepEqual(held.handoff.draft.instructions, blankText.instructions);
  await rpc('write', write('delete', blank.recipe.id, 1, null), author);

  const unassigned = await submit(content);
  await client.decide(token, unassigned.version, 'approved_for_preparation');
  const unassignedReceipt = await client.inspectHandoff(token, unassigned.version);
  const pending = await preparePrivateRecipeDraft(client, token, unassignedReceipt);
  assert.deepEqual(pending.missing, ['identity']);
  assert.equal(pending.source, null);
  const assigned = await preparePrivateRecipeDraft(client, token, unassignedReceipt, identity);
  assert.equal(assigned.handoff.draftId, pending.handoff.draftId);
  assert.equal(assigned.source, prepared.source);
  assert.deepEqual(await preparePrivateRecipeDraft(client, token, unassignedReceipt), assigned);
  await rpc('write', write('delete', unassigned.recipe.id, 1, null), author);

  for (const decision of ['rejected','approved_for_preparation']) {
    const other = await submit(content);
    await client.decide(token, other.version, decision);
    if (decision === 'rejected') {
      await assert.rejects(client.inspectHandoff(token, other.version), unavailable);
    } else {
      const withdrawnReceipt = await client.inspectHandoff(token, other.version);
      await rpc('write', write('withdraw', other.version.id, 1, null), author);
      await assert.rejects(client.prepareHandoff(token, withdrawnReceipt), unavailable);
    }
    await rpc('write', write('delete', other.recipe.id, 1, null), author);
  }
  await rpc('write', write('delete', recipe.id, 2, null), author);
}

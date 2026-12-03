import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { countGkVersions } from '../src/features/recipes/gk-only-types';
import { GkOnlyVariantPanel } from '../src/features/recipes/GkOnlyVariantPanel';
import { fingerprint } from '../scripts/gk80-candidate-model';
import { mixedApprovalPath, mixedBindingsPath, mixedPolicySha256, MIXED_EVIDENCE_METHOD, type MixedEvidencePacket } from '../scripts/gk100-mixed-evidence';
import { parsePointReviewVariant, type PointReviewCandidate } from '../scripts/gk100-point-packet';
import { textHash } from '../scripts/gk149-model';
import { applyDecisions, checkBatch, checkMixedReviewBatch, prepareRelease, type Batch, type Classification, type Decisions } from '../scripts/gk100-approval-factory';
import { makeReleaseBundle, verifyReleaseBundle } from '../scripts/gk100-approval-release';
import { historicalFarinataForApprovedPanVersion } from '../scripts/gk100-farinata-sealed-source';

const base = '1'.repeat(40);
const original = 'original recipe';
const note = 'reviewed calculation note';
const locale = { fi: 'fi', en: 'en', sv: 'sv', th: 'th' };

function fixture(size = 2) {
  const files = new Map<string, string>();
  const batch: Batch = { schemaVersion: 1, batchId: 'test-batch', candidates: [] };
  for (let index = 0; index < size; index++) {
    const recipeId = 'fixture-' + index;
    const packetPath = 'docs/nutrition/' + recipeId + '-release-candidate.json';
    const originalPath = 'reseptit/paaruoat/' + recipeId + '.md';
    const evidencePath = 'docs/nutrition/' + recipeId + '.md';
    files.set(originalPath, original);
    files.set(evidencePath, note);
    const packet = {
      recipeId, servings: 2, reviewState: 'PREPARED_FOR_REVIEW', publicationAuthorized: false,
      boundFiles: { [originalPath]: textHash(original), [evidencePath]: textHash(note) },
      preparation: locale, limitation: locale, unroundedGk: '5',
      inputs: [[100, 20, 50]], ingredients: [{ name: locale, grams: 100 }],
      sources: ['HUMAN_GI', 'CARBOHYDRATE'].map(kind => ({
        kind, title: 'Fixture source', url: 'https://example.invalid/', note: 'Fixture only',
      })),
    };
    const raw = JSON.stringify(packet);
    files.set(packetPath, raw);
    batch.candidates.push({ recipeId, packetPath, classification: {
      candidateSha256: textHash(raw), risk: 'LOW', reasons: ['fixture'],
      contentChange: 'GK_ONLY', contentSummary: 'Fixture GK version', outcome: 'READY_FOR_APPROVAL',
      review: { depth: 'LIGHT', evidence: 'fixture review' },
    } });
  }
  const read = (file: string) => {
    const value = files.get(file);
    if (value === undefined) throw Error('Missing fixture ' + file);
    return value;
  };
  return { batch, files, read };
}

const coverage = { schemaVersion: 1 as const, mainSha: base, numericRecipeIds: [] };
function approve(checked: ReturnType<typeof checkBatch>, recipeId: string): Decisions {
  const row = checked.manifest.candidates.find(candidate => candidate.recipeId === recipeId);
  assert(row?.technical === 'PASS');
  const { candidateSha256, originalSha256, inputSha256 } = row;
  return { schemaVersion: 1, manifestSha256: checked.manifest.manifestSha256, records: [
    { recipeId, candidateSha256, originalSha256, inputSha256, decision: 'APPROVE', evidence: 'fixture approval' },
  ] };
}

test('25 recipes are handled independently, with explicit approval and no publication inference', () => {
  const { batch, files, read } = fixture(25);
  files.delete(batch.candidates[24].packetPath);
  const checked = checkBatch(batch, read);
  assert.equal(checked.manifest.candidates.filter(row => row.state === 'READY_FOR_APPROVAL').length, 24);
  const decisions = approve(checked, 'fixture-0');
  const plan = prepareRelease(checked, decisions, coverage, base, read);
  assert.deepEqual(plan.variants.map(variant => variant.recipeId), ['fixture-0']);
  assert.equal(plan.expectedCoverageDelta, 1);
  assert.equal(plan.rows[24].state, 'BLOCKED');
  assert.equal(plan.rows[1].state, 'READY_FOR_APPROVAL');
  assert(!plan.rows.some(row => row.state === 'PUBLISHED'));
  const bundle = makeReleaseBundle(checked, batch, decisions, plan);
  assert.throws(() => verifyReleaseBundle(bundle, { schemaVersion: 1, bundleSha256: '', evidence: '' }, read),
    /GK100_RELEASE_AUTHORIZATION/);
  assert.deepEqual(verifyReleaseBundle(bundle, {
    schemaVersion: 1, bundleSha256: bundle.bundleSha256, evidence: 'fixture authorization',
  }, read), plan.variants);
});

test('a new GK-only release cannot use a subtotal with an unbounded omission', () => {
  const { batch, files, read } = fixture(1);
  const entry = batch.candidates[0];
  const packet = JSON.parse(read(entry.packetPath));
  packet.ingredients.push({ name: locale, grams: 2 });
  packet.omissions = [{ ingredientIndex: 1, choPer100g: 40 }];
  const raw = JSON.stringify(packet);
  files.set(entry.packetPath, raw);
  entry.classification = {
    ...entry.classification!, candidateSha256: textHash(raw), risk: 'MEDIUM',
    review: { depth: 'FOCUSED', evidence: 'fixture review' },
  };
  const checked = checkBatch(batch, read);
  const decisions = approve(checked, entry.recipeId);
  const plan = prepareRelease(checked, decisions, coverage, base, read);
  assert.equal(plan.rows[0].reason, 'UNBOUNDED_OMISSION_IN_NEW_RELEASE');
  assert.deepEqual(plan.variants, []);
  const oldPlan = { ...plan, variants: [checked.variants.get(entry.recipeId)!],
    expectedCoverageDelta: 1, expectedVariantCoverageDelta: 1 };
  const bundle = makeReleaseBundle(checked, batch, decisions, oldPlan);
  assert.throws(() => verifyReleaseBundle(bundle, {
    schemaVersion: 1, bundleSha256: bundle.bundleSha256, evidence: 'fixture approval',
  }, read), /UNBOUNDED_OMISSION_IN_NEW_RELEASE/);
});

test('a sealed study serving keeps its scope and quantities beside the GL estimate', () => {
  const { batch, files, read } = fixture(1);
  const entry = batch.candidates[0];
  const packet = JSON.parse(read(entry.packetPath));
  packet.servings = 1;
  packet.unroundedGk = '10';
  packet.preparation = { ...locale, en: 'Study servings: {{servings}}. Fixed amount: 100 g.' };
  packet.limitation = { ...locale, en: 'Only the food served in the study.' };
  const raw = JSON.stringify(packet);
  files.set(entry.packetPath, raw);
  entry.classification!.candidateSha256 = textHash(raw);
  const unmarked = checkBatch(batch, read);
  entry.studyServing = true;
  assert.equal(checkBatch(batch, read).manifest.candidates[0].reason, 'INVALID_STUDY_SERVING');
  entry.classification!.studyServing = true;
  const checked = checkBatch(batch, read);
  delete entry.studyServing;
  assert.equal(checkBatch(batch, read).manifest.candidates[0].reason, 'INVALID_STUDY_SERVING');
  entry.studyServing = true;
  assert.throws(() => applyDecisions(checked, approve(unmarked, entry.recipeId)), /INVALID_OR_STALE_DECISIONS/);
  const decisions = approve(checked, entry.recipeId);
  const legacyCoverage = prepareRelease(checked, decisions, coverage, base, read);
  assert.equal(legacyCoverage.rows[0].reason, 'MAIN_STUDY_COVERAGE_REQUIRED');
  const plan = prepareRelease(checked, decisions, { ...coverage, studyServingRecipeIds: [] }, base, read);
  const bundle = makeReleaseBundle(checked, batch, decisions, plan);
  const authorize = (bundleSha256: string) => ({
    schemaVersion: 1 as const, bundleSha256, evidence: 'fixture authorization',
  });
  const [variant] = verifyReleaseBundle(bundle, authorize(bundle.bundleSha256), read);
  assert.equal(plan.rows[0].state, 'RELEASE_READY');
  assert.equal(bundle.expectedCoverageDelta, 0);

  const { bundleSha256: _, ...body } = bundle;
  const overstated = { ...body, expectedCoverageDelta: 1 };
  const forged = { ...overstated, bundleSha256: fingerprint(overstated) };
  assert.throws(() => verifyReleaseBundle(forged, authorize(forged.bundleSha256), read), /GK100_RELEASE_COVERAGE_DELTA/);

  const existingRecipe = { ...coverage, numericRecipeIds: [entry.recipeId], studyServingRecipeIds: [] };
  const existingStudy = { ...coverage, studyServingRecipeIds: [entry.recipeId] };
  assert.equal(prepareRelease(checked, decisions, existingRecipe, base, read).rows[0].state, 'RELEASE_READY');
  assert.equal(prepareRelease(checked, decisions, existingStudy, base, read).rows[0].reason, 'MAIN_ALREADY_HAS_STUDY_SERVING');
  assert.equal(prepareRelease(unmarked, approve(unmarked, entry.recipeId), existingStudy, base, read).expectedCoverageDelta, 1);

  const missingOriginal = [{ recipeId: entry.recipeId, status: 'INSUFFICIENT_SOURCE_DATA' }];
  const studyOnly = countGkVersions(missingOriginal, [variant]);
  assert.deepEqual(studyOnly.numericRecipeIds, []);
  assert.deepEqual(studyOnly.studyServingRecipeIds, [entry.recipeId]);
  assert.deepEqual([studyOnly.numericRecipes, studyOnly.missing, studyOnly.additionalA, studyOnly.additionalB], [0, 1, 0, 0]);
  const home = unmarked.variants.get(entry.recipeId)!;
  const both = countGkVersions(missingOriginal, [variant, home]);
  assert.deepEqual(both, countGkVersions(missingOriginal, [home, variant]));
  assert.deepEqual(both.numericRecipeIds, [entry.recipeId]);
  assert.deepEqual(both.studyServingRecipeIds, [entry.recipeId]);
  assert.deepEqual([both.numericRecipes, both.missing, both.additionalA, both.additionalB], [1, 0, 0, 1]);
  const withOriginal = countGkVersions([{ ...missingOriginal[0], status: 'CALCULATED' }], [variant]);
  assert.equal(withOriginal.originalNumeric, 1);
  assert.equal(withOriginal.additionalA, 0);
  assert.throws(() => countGkVersions(missingOriginal, [variant, variant]), /distinct recipe within its scope/);
  assert.throws(() => countGkVersions(missingOriginal, [{ ...variant, point: null }]), /Numeric GK-only value missing/);
  const html = renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement(GkOnlyVariantPanel, { variant, locale: 'en', servings: 4 })));
  const [summary] = html.split('<details');
  assert.match(summary, /GL for the study serving/);
  assert.match(summary, /Only the food served in the study/);
  assert.match(html, /Study servings: 1/);
  assert.match(html, /100 g · en/);
  assert.doesNotMatch(html, /400 g/);
  for (const kind of ['B_CODING', 'PUBLISHED_CODING']) {
    const coded = JSON.stringify({ ...packet, sources: [...packet.sources,
      { kind, title: 'Fixture code', url: 'https://example.invalid/', note: 'Fixture only' },
    ] });
    files.set(entry.packetPath, coded);
    entry.classification!.candidateSha256 = textHash(coded);
    const [row] = checkBatch(batch, read).manifest.candidates;
    assert.equal(row.state, 'BLOCKED');
    assert.equal(row.reason, 'INVALID_STUDY_SERVING');
  }
});

test('different recipe, candidate revision or original invalidates the approval', () => {
  const { batch, files, read } = fixture();
  const checked = checkBatch(batch, read);
  const decision = approve(checked, 'fixture-0');
  const borrowed = { ...decision, records: [{ ...decision.records[0], recipeId: 'fixture-1' }] };
  assert.equal(applyDecisions(checked, borrowed)[1].reason, 'STALE_OR_WRONG_DECISION_BINDING');
  const path = batch.candidates[0].packetPath;
  files.set(path, read(path) + '\n');
  const changed = checkBatch(batch, read);
  assert.throws(() => applyDecisions(changed, decision), /INVALID_OR_STALE_DECISIONS/);
  files.set(path, read(path).trimEnd());
  const incompatible = (file: string) => file.endsWith('fixture-0.md') ? 'changed' : read(file);
  assert.equal(prepareRelease(checked, decision, coverage, base, incompatible).rows[0].reason, 'MAIN_ORIGINAL_CHANGED');
});

test('unreviewed high risk, original content changes and unknown classifier outcomes fail closed', () => {
  const { batch, read } = fixture(3);
  batch.candidates[0].classification!.risk = 'HIGH';
  batch.candidates[1].classification!.contentChange = 'ORIGINAL_CHANGE';
  Object.assign(batch.candidates[2].classification!, { outcome: 'UNKNOWN' });
  assert.deepEqual(checkBatch(batch, read).manifest.candidates.map(row => row.state),
    ['REVIEW_REQUIRED', 'BLOCKED', 'BLOCKED']);
});

test('existing numeric coverage and duplicate recipe IDs are excluded', () => {
  const { batch, read } = fixture(3);
  batch.candidates[2] = batch.candidates[1];
  const checked = checkBatch(batch, read);
  const plan = prepareRelease(checked, approve(checked, 'fixture-0'),
    { ...coverage, numericRecipeIds: ['fixture-0'] }, base, read);
  assert.equal(plan.expectedCoverageDelta, 0);
  assert.deepEqual(plan.rows.map(row => row.reason), [
    'MAIN_ALREADY_HAS_NUMERIC_GK', 'DUPLICATE_RECIPE_ID', 'DUPLICATE_RECIPE_ID',
  ]);
});

test('an ingredient absent from the calculation and accounting blocks only its recipe', () => {
  const { batch, files, read } = fixture();
  const entry = batch.candidates[0];
  const packet = JSON.parse(read(entry.packetPath));
  packet.ingredients.push({ name: { ...locale, en: 'Sugar' }, grams: 500 });
  const raw = JSON.stringify(packet);
  files.set(entry.packetPath, raw);
  entry.classification!.candidateSha256 = textHash(raw);

  const checked = checkBatch(batch, read);
  assert.match(checked.manifest.candidates[0].reason!, /UNACCOUNTED_GK_INGREDIENT: fixture-0 index 1/);
  assert.equal(checked.manifest.candidates[0].state, 'BLOCKED');
  const plan = prepareRelease(checked, approve(checked, 'fixture-1'), coverage, base, read);
  assert.deepEqual(plan.variants.map(variant => variant.recipeId), ['fixture-1']);
});

test('an explicit exclusion requires a bound calculation note and cannot overlap another row', () => {
  const { batch, files, read } = fixture(1);
  const entry = batch.candidates[0];
  const packet = JSON.parse(read(entry.packetPath));
  packet.ingredients.push({ name: { ...locale, en: 'Water' }, grams: 100 });
  packet.exclusions = [{ ingredientIndex: 1, kind: 'ZERO_CHO', rationale: 'Plain water', evidencePath: 'docs/nutrition/fixture-0.md' }];
  const check = () => {
    const raw = JSON.stringify(packet);
    files.set(entry.packetPath, raw);
    entry.classification!.candidateSha256 = textHash(raw);
    return checkBatch(batch, read).manifest.candidates[0];
  };
  assert.equal(check().state, 'READY_FOR_APPROVAL');
  packet.exclusions[0].evidencePath = 'docs/nutrition/unbound.md';
  assert.match(check().reason!, /Invalid GK ingredient exclusion/);
  packet.exclusions[0].evidencePath = 'docs/nutrition/fixture-0.md';
  packet.omissions = [{ ingredientIndex: 1, choPer100g: 0.5 }];
  assert.match(check().reason!, /duplicate GK ingredient accounting/);
});


test('published ingredients contain display fields only', () => {
  const { batch, files, read } = fixture(1);
  const entry = batch.candidates[0];
  const packet = JSON.parse(read(entry.packetPath));
  Object.assign(packet.ingredients[0], { choPer100g: 20, gi: 50, composition: { id: 'evidence' } });
  const raw = JSON.stringify(packet);
  files.set(entry.packetPath, raw);
  entry.classification!.candidateSha256 = textHash(raw);

  const checked = checkBatch(batch, read);
  assert.equal(checked.manifest.candidates[0].state, 'READY_FOR_APPROVAL');
  assert.deepEqual(checked.variants.get(entry.recipeId)?.ingredients, [{ name: locale, grams: 100 }]);
});

test('legacy A and B retain their existing accounting and source gate', () => {
  const { batch, read, files } = fixture(1);
  const entry = batch.candidates[0];
  const packet = JSON.parse(read(entry.packetPath));
  delete entry.classification;
  const check = () => {
    files.set(entry.packetPath, JSON.stringify(packet));
    return checkBatch(batch, read).manifest.candidates[0];
  };
  let row = check();
  assert(row.technical === 'PASS');
  assert.equal(row.method, 'B');
  assert.equal(row.point, 5);
  packet.ingredients.push({ name: locale, grams: 100 });
  packet.omissions = [{ ingredientIndex: 1, choPer100g: 0.5 }];
  row = check();
  assert(row.technical === 'PASS');
  assert.equal(row.method, 'A');
  assert.equal(row.omittedCho, 0.25);
  packet.sources.push({ ...packet.sources[0], kind: 'B_CODING' });
  assert.match(check().reason!, /B-only GI coding cannot be combined with A-method omissions/);
  packet.ingredients.pop();
  delete packet.omissions;
  row = check();
  assert(row.technical === 'PASS');
  assert.equal(row.method, 'B');
});

test('point review applies strict decimal omission caps to mass and volume inputs', () => {
  const { batch, read, files } = fixture(1);
  const entry = batch.candidates[0];
  const packet = JSON.parse(read(entry.packetPath)) as PointReviewCandidate;
  const check = () => {
    const raw = JSON.stringify(packet);
    files.set(entry.packetPath, raw);
    Object.assign(entry.classification!, { candidateSha256: textHash(raw), risk: 'HIGH',
      review: { depth: 'DEEP', evidence: 'Fixture review' } });
    return checkBatch(batch, read).manifest.candidates[0];
  };
  packet.servings = 9;
  packet.unroundedGk = String(10 / 9);
  packet.omissions = [{ ingredientIndex: 1, choPer100ml: 0.288 }];
  for (const [amount, allowed] of [[3124.9999999999995, true], [3125, false], [3125.0000000000005, false]] as const) {
    packet.ingredients[1] = { name: locale, grams: null, quantity: { amount, unit: 'ml' } };
    const row = check();
    assert.equal(row.state, allowed ? 'READY_FOR_APPROVAL' : 'BLOCKED', String(amount));
    if (allowed) assert.equal(row.ownerStatus, 'PENDING');
    else assert.match(row.reason!, /GK omission exceeds ingredient limit/);
  }
  packet.servings = 1;
  packet.unroundedGk = '10';
  packet.ingredients = Array.from({ length: 4 }, () => ({ name: locale, grams: 100 }));
  for (const [last, allowed] of [[0.9499999999999998, true], [0.95, false], [0.9500000000000001, false]] as const) {
    for (const values of [[0.35, 0.70, last], [0.70, last, 0.35]]) {
      packet.omissions = values.map((choPer100g, index) => ({ ingredientIndex: index + 1, choPer100g }));
      const row = check();
      assert.equal(row.state, allowed ? 'READY_FOR_APPROVAL' : 'BLOCKED', values.join(','));
      if (allowed) assert.equal(row.ownerStatus, 'PENDING');
      else assert.match(row.reason!, /GK omissions exceed cumulative limit/);
    }
  }
});

function mixedFixture() {
  const { batch, read, files } = fixture(1);
  const entry = batch.candidates[0];
  const { recipeId, servings, boundFiles, preparation, limitation } = JSON.parse(read(entry.packetPath));
  const packet: MixedEvidencePacket = {
    recipeId, servings, boundFiles, preparation, limitation, method: MIXED_EVIDENCE_METHOD,
    reviewState: 'PREPARED_FOR_REVIEW', publicationAuthorized: false,
    ingredients: [{ name: locale, grams: 100 }, { name: locale, grams: 100 },
      { name: locale, grams: null, quantity: { unit: 'ml', amount: 100 } }],
    rows: [
      { ingredientIndex: 0, bindingId: 'human', kind: 'HUMAN_GI' },
      { ingredientIndex: 1, bindingId: 'coded', kind: 'B_CODING' },
      { ingredientIndex: 2, bindingId: 'omit', kind: 'UNKNOWN', omissionReason: 'Small measured CHO, GI unresolved' },
    ],
  };
  const scopeSha256 = fingerprint({
    recipeId, originalSha256: boundFiles['reseptit/paaruoat/' + recipeId + '.md'],
    servings, ingredients: packet.ingredients, preparation,
  });
  const source = { url: 'https://example.invalid/', locator: 'Synthetic test data' };
  const common = { scopeSha256, applicability: 'Synthetic matching preparation', approvalEvidence: 'Test fixture only' };
  const bindings = {
    human: { ...common, ingredientIndex: 0,
      composition: { id: 'main', unit: 'g', availablePer100: 20, source },
      gi: { kind: 'HUMAN_GI', value: 120, source } },
    coded: { ...common, ingredientIndex: 1,
      composition: { id: 'coded-food', unit: 'g', availablePer100: 2, source },
      gi: { kind: 'B_CODING', value: 50, source } },
    omit: { ...common, ingredientIndex: 2,
      composition: { id: 'broth', unit: 'ml', availablePer100: 0.4, source }, gi: { kind: 'UNKNOWN' } },
  };
  const check = () => {
    files.set(mixedBindingsPath, JSON.stringify({ schemaVersion: 1, bindings }));
    const raw = JSON.stringify(packet);
    files.set(entry.packetPath, raw);
    Object.assign(entry.classification!, { candidateSha256: textHash(raw), risk: 'HIGH',
      review: { depth: 'DEEP', evidence: 'Fixture review' } });
    return checkBatch(batch, read);
  };
  return { batch, read, files, check, packet, bindings };
}

test('Mixed Evidence keeps measured GI above 100, codes and omissions separate', () => {
  const { check, bindings, packet } = mixedFixture();
  for (const kind of ['B_CODING', 'PUBLISHED_CODING'] as const) {
    bindings.coded.gi.kind = kind;
    packet.rows[1].kind = kind;
    const { manifest, variants } = check();
    const [row] = manifest.candidates;
    assert(row.technical === 'PASS' && row.mixedEvidence);
    assert.equal(row.method, MIXED_EVIDENCE_METHOD);
    assert.equal(row.state, 'REVIEW_REQUIRED');
    assert.equal(row.methodApproval, 'PENDING');
    assert.equal(row.point, 12.5);
    assert.equal(row.mixedEvidence.humanGk, 12);
    assert.equal(row.mixedEvidence.codedGk, 0.5);
    assert.equal(row.mixedEvidence.codedShare, 0.04);
    assert.equal(row.mixedEvidence.codedPercent, 4);
    assert.deepEqual(row.mixedEvidence.reviewFlags, []);
    assert.equal(row.omittedCho, 0.2);
    assert.equal(row.range, null);
    assert.equal(row.sources.find(source => source.kind === kind)?.note, bindings.coded.applicability);
    const { scenarios, isBiologicalBound, isConfidenceInterval } = row.mixedEvidence.uncertainty;
    assert.equal(isBiologicalBound, false);
    assert.equal(isConfidenceInterval, false);
    assert.deepEqual(scenarios.map(scenario => scenario.assumedGi), [0, 100, 150]);
    assert.deepEqual(scenarios.map(scenario => scenario.codedScenarioGk), [0, 1, 1.5]);
    assert.deepEqual(scenarios.map(scenario => scenario.omissionDeltaGk), [0, 0.2, 0.3]);
    assert.equal(scenarios[1].omissionRelativeChange, 0.016);
    assert.equal(scenarios[1].codingDeltaGk, 0.5);
    assert.equal(variants.size, 0);
  }
});

test('Mixed Evidence flags dominant coding and large combined stress independently', () => {
  const { batch, bindings, check, read } = mixedFixture();
  const inspect = () => {
    const checked = check();
    const row = checked.manifest.candidates[0];
    assert(row.technical === 'PASS' && row.mixedEvidence);
    assert.equal(row.state, 'REVIEW_REQUIRED');
    assert.equal(checked.variants.size, 0);
    return row;
  };
  bindings.human.composition.availablePer100 = 1;
  bindings.human.gi.value = 100;
  bindings.coded.composition.availablePer100 = 20;
  let row = inspect();
  assert.equal(row.point, 5.5);
  assert.equal(row.mixedEvidence!.codedShare, 5 / 5.5);
  assert.deepEqual(row.mixedEvidence!.uncertainty.scenarios.map(s => s.combinedGk), [0.5, 10.7, 15.8]);
  assert.equal(row.mixedEvidence!.uncertainty.scenarios[1].combinedRelativeChange, 5.2 / 5.5);
  assert.deepEqual(row.riskSignals.slice(-2), ['MIXED_CODE_DOMINANCE', 'MIXED_LARGE_GI100_STRESS_CHANGE']);
  batch.candidates[0].classification!.review!.inputSha256 = row.inputSha256;
  const approval = { schemaVersion: 1, decision: 'APPROVE_REVIEW_ONLY', policySha256: mixedPolicySha256, evidence: 'Fixture only' };
  assert.equal(checkMixedReviewBatch(batch, read, () => JSON.stringify(approval)).manifest.candidates[0].reason,
    'MIXED_EVIDENCE_SPECIAL_REVIEW_REQUIRED');

  // High code share with a code whose GI 100 stress has little effect.
  bindings.coded.gi.value = 100;
  assert.deepEqual(inspect().mixedEvidence!.reviewFlags, ['MIXED_CODE_DOMINANCE']);
  // Half of the point comes from the code, but the stress change exceeds 20%.
  bindings.human.composition.availablePer100 = 10;
  bindings.coded.gi.value = 50;
  row = inspect();
  assert.equal(row.mixedEvidence!.codedShare, 0.5);
  assert.deepEqual(row.mixedEvidence!.reviewFlags, ['MIXED_LARGE_GI100_STRESS_CHANGE']);

  bindings.human.composition.availablePer100 = 8.4;
  bindings.coded.composition.availablePer100 = 3.2;
  row = inspect();
  assert.equal(row.mixedEvidence!.uncertainty.scenarios[1].combinedRelativeChange, 0.2);
  assert.deepEqual(row.mixedEvidence!.reviewFlags, []);
});

test('Mixed Evidence blocks unknown GI, missing approval and reclassified coding', () => {
  const { packet, bindings, check } = mixedFixture();
  const row = () => check().manifest.candidates[0];
  packet.rows[2] = { ingredientIndex: 2, bindingId: 'omit', kind: 'UNKNOWN' };
  assert.equal(row().state, 'BLOCKED');
  assert.match(row().reason!, /UNRESOLVED_POSITIVE_MIXED_GI/);
  packet.rows[2] = { ...packet.rows[2], omissionReason: 'Documented' };
  packet.rows[1].bindingId = 'unapproved-composition';
  assert.match(row().reason!, /UNAPPROVED_MIXED_COMPOSITION_GI_BINDING/);
  packet.rows[1].bindingId = 'coded';
  packet.rows[1].kind = 'HUMAN_GI';
  assert.match(row().reason!, /MIXED_GI_EVIDENCE_KIND_MISMATCH/);
  packet.rows[1].kind = 'B_CODING';
  bindings.coded.scopeSha256 = '0'.repeat(64);
  assert.match(row().reason!, /UNAPPROVED_MIXED_COMPOSITION_GI_BINDING/);
});

test('Mixed Evidence checks individual, cumulative and absolute or relative omission limits', () => {
  const context = mixedFixture();
  const { bindings, check } = context;
  const reason = () => check().manifest.candidates[0].reason!;
  bindings.omit.composition.availablePer100 = 2;
  assert.match(reason(), /MIXED_OMISSION_EXCEEDS_INGREDIENT_LIMIT/);
  bindings.omit.composition.availablePer100 = 1.2;
  assert.match(reason(), /MIXED_OMISSION_STRESS_EXCEEDS_REVIEW_SCREEN/);
  bindings.omit.composition.availablePer100 = 0.4;
  bindings.human.composition.availablePer100 = 2;
  assert.match(reason(), /MIXED_OMISSION_STRESS_EXCEEDS_REVIEW_SCREEN/);

  const omissions = addMixedOmissionRows(context);
  omissions.forEach(binding => { binding.composition.availablePer100 = 1.6; });
  assert.match(reason(), /MIXED_OMISSIONS_EXCEED_CUMULATIVE_LIMIT/);
  for (const [last, below] of [[1.8999999999999997, true], [1.9, false], [1.9000000000000001, false]] as const) {
    for (const values of [[0.70, 1.40, last], [1.40, last, 0.70]]) {
      omissions.forEach((binding, index) => {
        binding.composition.availablePer100 = values[index];
      });
      assert.match(reason(), below ? /MIXED_OMISSION_STRESS_EXCEEDS_REVIEW_SCREEN/ : /MIXED_OMISSIONS_EXCEED_CUMULATIVE_LIMIT/, values.join(','));
    }
  }
});

function addMixedOmissionRows({ packet, bindings }: ReturnType<typeof mixedFixture>) {
  for (const index of [3, 4]) {
    packet.ingredients.push(packet.ingredients[2]);
    packet.rows.push({ ingredientIndex: index, bindingId: 'extra-' + index, kind: 'UNKNOWN', omissionReason: 'Documented' });
  }
  const scopeSha256 = fingerprint({ recipeId: packet.recipeId,
    originalSha256: packet.boundFiles['reseptit/paaruoat/fixture-0.md'], servings: packet.servings,
    ingredients: packet.ingredients, preparation: packet.preparation });
  for (const binding of Object.values(bindings)) binding.scopeSha256 = scopeSha256;
  const extra = [3, 4].map(ingredientIndex => ({
    ...bindings.omit, ingredientIndex, composition: { ...bindings.omit.composition },
  }));
  Object.assign(bindings, { 'extra-3': extra[0], 'extra-4': extra[1] });
  return [bindings.omit, ...extra];
}

for (const { screen, point, lastConcentrations } of [
  { screen: 'absolute', point: 12.5, lastConcentrations: [0.5999999999999999, 0.6, 0.6000000000000001] },
  { screen: 'relative', point: 4, lastConcentrations: [0.3999999999999999, 0.4, 0.4000000000000001] },
]) {
  test(`Mixed Evidence ${screen} omission stress allows equality and blocks exact excess in either order`, () => {
    const fixture = mixedFixture();
    const { packet, bindings, check } = fixture;
    const omissions = addMixedOmissionRows(fixture);
    if (screen === 'relative') {
      bindings.human.composition.availablePer100 = 7;
      bindings.human.gi.value = 100;
    }
    const omissionRows = packet.rows.slice(2);
    for (const [position, last] of lastConcentrations.entries()) {
      const concentrations = [0.1, 0.3, last];
      omissions.forEach((binding, index) => { binding.composition.availablePer100 = concentrations[index]; });
      for (const order of [[0, 1, 2], [1, 2, 0]]) {
        packet.rows.splice(2, 3, ...order.map(index => omissionRows[index]));
        const [row] = check().manifest.candidates;
        const context = `last concentration ${last}, order ${order.join(',')}`;
        if (position === 2) {
          assert.equal(row.state, 'BLOCKED', context);
          assert.match(row.reason!, /MIXED_OMISSION_STRESS_EXCEEDS_REVIEW_SCREEN/, context);
        } else {
          assert(row.technical === 'PASS' && row.mixedEvidence, context);
          assert.equal(row.state, 'REVIEW_REQUIRED', context);
          assert.equal(row.point, point, context);
          const reported = order.reduce((sum, index) => sum + 100 * concentrations[index] / 200, 0);
          assert.equal(row.mixedEvidence.omittedCho, reported, context);
          assert.equal(row.mixedEvidence.uncertainty.scenarios[1].omissionRelativeChange, reported * 100 / 100 / point, context);
        }
      }
    }
  });
}

test('Mixed Evidence relative omission stress uses the exact coded and human point and accepts zero omissions', () => {
  const { packet, bindings, check } = mixedFixture();
  bindings.human.composition.availablePer100 = 7;
  bindings.human.gi.value = 100;
  bindings.omit.composition.availablePer100 = 0.8;
  for (const [codedCho, allowed] of [[1.9999999999999998, false], [2, true], [2.0000000000000004, true]] as const) {
    bindings.coded.composition.availablePer100 = codedCho;
    const [row] = check().manifest.candidates;
    if (!allowed) {
      assert.equal(row.state, 'BLOCKED');
      assert.match(row.reason!, /MIXED_OMISSION_STRESS_EXCEEDS_REVIEW_SCREEN/);
    } else {
      assert(row.technical === 'PASS' && row.mixedEvidence);
      assert.equal(row.mixedEvidence.humanGk, 3.5);
      assert.equal(row.mixedEvidence.codedGk, 100 * codedCho / 200 * 50 / 100);
      assert.equal(row.point, 4);
    }
  }
  bindings.omit.composition.availablePer100 = 0;
  packet.rows[2] = { ingredientIndex: 2, bindingId: 'omit', kind: 'UNKNOWN' };
  const [zero] = check().manifest.candidates;
  assert(zero.technical === 'PASS' && zero.mixedEvidence);
  assert.equal(zero.mixedEvidence.omittedCho, 0);
  assert.ok(zero.mixedEvidence.uncertainty.scenarios.every(scenario => scenario.omissionRelativeChange === 0));
});

test('Mixed Evidence binds both source input and original and cannot enter either release path', () => {
  const { batch, packet, bindings, check, files, read } = mixedFixture();
  const checked = check();
  const decisions = approve(checked, 'fixture-0');
  assert.equal(applyDecisions(checked, decisions)[0].state, 'REVIEW_REQUIRED');
  const plan = prepareRelease(checked, decisions, coverage, base, read);
  assert.equal(plan.expectedCoverageDelta, 0);
  const bundle = makeReleaseBundle(checked, batch, decisions, plan);
  assert.throws(() => verifyReleaseBundle(bundle, { schemaVersion: 1, bundleSha256: '', evidence: '' }, read),
    /GK100_RELEASE_AUTHORIZATION/);
  const { bundleSha256: _, ...body } = bundle;
  const forgedBody = { ...body, recipeIds: [packet.recipeId], expectedCoverageDelta: 1 };
  const forged = { ...forgedBody, bundleSha256: fingerprint(forgedBody) };
  assert.throws(() => verifyReleaseBundle(forged, {
    schemaVersion: 1, bundleSha256: forged.bundleSha256, evidence: 'Fixture publication authorization',
  }, read), /GK100_RELEASE_OWNER_APPROVAL/);

  bindings.coded.gi.value = 45;
  assert.throws(() => applyDecisions(check(), decisions), /INVALID_OR_STALE_DECISIONS/);
  files.set('reseptit/paaruoat/fixture-0.md', 'altered original');
  assert.match(check().manifest.candidates[0].reason!, /GK point binding changed/);
  assert.throws(() => parsePointReviewVariant(read(batch.candidates[0].packetPath), read), /Invalid GK point review/);
});

test('the Lontong quantities fail even if its rice and tofu are treated as bound', () => {
  const { packet, bindings, check } = mixedFixture();
  bindings.human.composition.availablePer100 = 31.6;
  bindings.human.gi.value = 89;
  bindings.coded.composition.availablePer100 = 1.8;
  // Isolate each unresolved row with the rice and tofu retained.
  for (const availableCho of [3.40, 4.97, 0.70]) {
    bindings.omit.composition.availablePer100 = 2 * availableCho;
    packet.rows[2] = { ingredientIndex: 2, bindingId: 'omit', kind: 'UNKNOWN' };
    assert.match(check().manifest.candidates[0].reason!, /UNRESOLVED_POSITIVE_MIXED_GI/);
    packet.rows[2] = { ...packet.rows[2], omissionReason: 'Stress-test the omission route' };
    assert.match(check().manifest.candidates[0].reason!,
      availableCho >= 1 ? /MIXED_OMISSION_EXCEEDS_INGREDIENT_LIMIT/ : /MIXED_OMISSION_STRESS_EXCEEDS_REVIEW_SCREEN/);
  }
});

test('the sealed Okayu version passes review with zero omissions and an exact method decision', () => {
  const packetPath = 'docs/nutrition/gk80-operation80-okayu-release-candidate.json';
  const readRepo = (path: string) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
  const legacyRaw = readRepo(packetPath);
  // Reuse the exact version and sources reviewed for PR #240. The registry
  // below exists only in this test, never in the Factory's live registry.
  assert.equal(textHash(legacyRaw), '7cb7dcc89d49a7b869197100bd7a4611c6666f3878bdb5528cae8be906484a7b');
  const { recipeId, servings, boundFiles, preparation, limitation, ingredients, reviewState, publicationAuthorized,
    inputs, sources } = JSON.parse(legacyRaw) as PointReviewCandidate;
  const originalPath = 'reseptit/aamupalat/' + recipeId + '.md';
  const scopeSha256 = fingerprint({ recipeId, originalSha256: boundFiles[originalPath], servings, ingredients, preparation });
  const source = ({ url, title }: typeof sources[number]) => ({ url, locator: title });
  const rows: MixedEvidencePacket['rows'] = [
    { ingredientIndex: 0, bindingId: 'rice', kind: 'HUMAN_GI' },
    { ingredientIndex: 1, bindingId: 'umeboshi', kind: 'B_CODING' },
    { ingredientIndex: 2, bindingId: 'sesame', kind: 'B_CODING' },
    { ingredientIndex: 3, bindingId: 'spring-onion', kind: 'B_CODING' },
    { ingredientIndex: 4, bindingId: 'water', kind: 'UNKNOWN' },
  ];
  const bindings = Object.fromEntries(rows.map(({ ingredientIndex, bindingId, kind }) => {
    const input = inputs[ingredientIndex];
    return [bindingId, {
      scopeSha256, ingredientIndex,
      composition: { id: bindingId, unit: input ? 'g' : 'ml', availablePer100: input?.[1] ?? 0,
        source: input ? source(sources[ingredientIndex + 1])
          : { url: 'https://github.com/ozirix-dev/Reseptit/blob/3cb570f53ae5506831efc9ff9e9a0f6f8de19705/docs/nutrition/gk80-operation80-batch-08.md', locator: 'Plain cooking water' } },
      gi: input ? { kind, value: input[2], source: source(sources[kind === 'HUMAN_GI' ? 0 : 5]) } : { kind },
      applicability: 'Exact Okayu preparation reviewed in PR #240',
      approvalEvidence: 'PR #240 archive reference for test only',
    }];
  }));
  const packet: MixedEvidencePacket = { recipeId, servings, boundFiles, preparation, limitation, ingredients,
    reviewState, publicationAuthorized, rows, method: MIXED_EVIDENCE_METHOD };
  const raw = JSON.stringify(packet);
  const read = (path: string) => {
    if (path === packetPath) return raw;
    if (path === mixedBindingsPath) return JSON.stringify({ schemaVersion: 1, bindings });
    return readRepo(path);
  };
  const batch: Batch = { schemaVersion: 1, batchId: 'okayu-validation', candidates: [{ recipeId, packetPath }] };
  const [row] = checkBatch(batch, read).manifest.candidates;
  assert(row.technical === 'PASS' && row.mixedEvidence);
  assert.equal(row.state, 'REVIEW_REQUIRED');
  assert.equal(row.mixedEvidence.policySha256, mixedPolicySha256);
  assert.equal(row.omittedCho, 0);
  assert.deepEqual(row.riskSignals, ['ASSIGNED_GI']);
  assert.equal(row.mixedEvidence.point.toFixed(4), '36.7676');
  assert.equal(row.mixedEvidence.codedGk.toFixed(4), '0.2301');
  assert.deepEqual(row.mixedEvidence.uncertainty.scenarios.map(s => s.combinedGk.toFixed(4)),
    ['36.5375', '37.0925', '37.3700']);

  const approval = { schemaVersion: 1, decision: 'APPROVE_REVIEW_ONLY', policySha256: mixedPolicySha256, evidence: 'Test only' };
  const readMain = (path: string) => {
    assert.equal(path, mixedApprovalPath);
    return JSON.stringify(approval);
  };
  const readMainWithoutApproval = (path: string) => {
    if (path === mixedApprovalPath) throw Object.assign(new Error('Approval file absent in test'), { code: 'ENOENT' });
    return readRepo(path);
  };
  assert.throws(() => checkMixedReviewBatch(batch, read, readMainWithoutApproval), /MIXED_EVIDENCE_METHOD_APPROVAL_REQUIRED/);
  assert.throws(() => checkMixedReviewBatch(batch, read, () => JSON.stringify({ ...approval, policySha256: '0'.repeat(64) })),
    /INVALID_OR_STALE_MIXED_EVIDENCE_METHOD_APPROVAL/);
  const [entry] = batch.candidates;
  const review: NonNullable<Classification['review']> = { depth: 'FOCUSED', evidence: 'Test only', inputSha256: row.inputSha256 };
  entry.classification = { candidateSha256: textHash(raw), risk: 'HIGH', contentChange: 'GK_ONLY',
    contentSummary: 'Water-based Okayu with weighed toppings', reasons: ['Test only'], outcome: 'OWNER_DECISION', review };
  assert.equal(checkMixedReviewBatch(batch, read, readMain).manifest.candidates[0].reason, 'RISK_MATCHED_REVIEW_REQUIRED');
  review.depth = 'DEEP';
  const checked = checkMixedReviewBatch(batch, read, readMain);
  assert.equal(checked.manifest.candidates[0].state, 'OWNER_DECISION');
  assert.equal(checkBatch(batch, read).manifest.candidates[0].state, 'REVIEW_REQUIRED');
  const decisions = approve(checked, recipeId);
  assert.equal(applyDecisions(checked, decisions)[0].state, 'OWNER_APPROVED');
  const plan = prepareRelease(checked, decisions, coverage, base, read);
  assert.equal(plan.rows[0].reason, 'NO_RELEASE_VARIANT_FOR_REVIEW_ONLY_METHOD');
  assert.equal(plan.expectedCoverageDelta, 0);
  bindings['spring-onion'].composition.availablePer100 = 4.75;
  assert.equal(checkMixedReviewBatch(batch, read, readMain).manifest.candidates[0].reason, 'MIXED_EVIDENCE_INPUT_REVIEW_REQUIRED');
});


test('sealed V3.1 releases accept only reviewed source metadata on LF and CRLF checkouts', () => {
  const readRepo = (path: string) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
  const { bundle, authorization } = JSON.parse(readRepo('docs/nutrition/gk100-approved-releases/v31-eight.json'));
  for (const crlf of [false, true]) {
    const read = (path: string) => {
      const contents = readRepo(path).replaceAll('\r\n', '\n');
      return crlf ? contents.replaceAll('\n', '\r\n') : contents;
    };
    const variants = verifyReleaseBundle(bundle, authorization, read);
    assert.equal(variants.length, 8);
    assert.equal(variants.filter(variant => variant.studyServing).length, 7);
  }
});

test('reviewed locale metadata cannot conceal a new preparation in a sealed source', () => {
  const readRepo = (path: string) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
  const { bundle, authorization } = JSON.parse(readRepo('docs/nutrition/gk100-approved-releases/v31-eight.json'));
  const changedRead = (path: string) => readRepo(path) +
    (path === 'reseptit/aamupalat/marjainen-chiavanukas.md' ? '\nUnreviewed preparation change\n' : '');
  assert.throws(() => verifyReleaseBundle(bundle, authorization, changedRead), /GK100_RELEASE_CANDIDATE_CHANGED/);
});


test('GK-only release forecasts never claim original-recipe coverage; v2 bundles reject forged original deltas', () => {
  const {batch,read}=fixture(1);const checked=checkBatch(batch,read);const decisions=approve(checked,'fixture-0');
  const plan=prepareRelease(checked,decisions,{...coverage,originalRecipeIds:[],variantRecipeIds:[]},base,read);
  assert.deepEqual([plan.expectedOriginalCoverageDelta,plan.expectedVariantCoverageDelta,plan.expectedStudyServingDelta],[0,1,0]);
  const bundle=makeReleaseBundle(checked,batch,decisions,plan);
  assert.equal(bundle.coverageScopeVersion,2);
  const {bundleSha256:_,...body}=bundle;
  const forgedBody={...body,expectedOriginalCoverageDelta:1};const forged={...forgedBody,bundleSha256:fingerprint(forgedBody)};
  assert.throws(()=>verifyReleaseBundle(forged,{schemaVersion:1,bundleSha256:forged.bundleSha256,evidence:'test only'},read),/GK100_RELEASE_COVERAGE_SCOPE/);
  const {coverageScopeVersion:ignoredScopeVersion,...unversionedBody}=forgedBody;const unversioned={...unversionedBody,bundleSha256:fingerprint(unversionedBody)};
  assert.throws(()=>verifyReleaseBundle(unversioned,{schemaVersion:1,bundleSha256:unversioned.bundleSha256,evidence:'test only'},read),/GK100_RELEASE_COVERAGE_SCOPE/);
  assert.throws(()=>prepareRelease(checked,decisions,{...coverage,numericRecipeIds:['fixture-0'],originalRecipeIds:[],variantRecipeIds:[]},base,read),/INVALID_MAIN_COVERAGE_SCOPES/);
});

// This is an exact, pre-reviewed editorial change to the original *oven*
// farinata. The published GK100 *pan* variant stays sealed to the old recipe.
test('reviewed farinata correction preserves its sealed pan variant and fails closed on other edits', () => {
  const readRepo = (file: string) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
  const recipePath = 'reseptit/aamupalat/valimerellinen-farinata-aamupalaksi.md';
  const historical = readRepo('site/tests/fixtures/gk100-farinata-historical.md');
  const correctedRecipeTextFrom = (original: string, oldSteps: string, nextSteps: string) =>
    original.replace('time_total_min: 25', 'time_total_min: 55').replace(oldSteps, nextSteps);
  const previousSteps = "1. Sekoita jauhot tai viljat ja muut kuivat ainekset kulhossa. Lisää neste vähitellen ja vatkaa tasaiseksi taikinaksi.\n2. Anna taikinan levätä 10 minuuttia. Jos käytät kokonaisia palkokasveja tai viljoja taikinapohjana, niiden tulee olla liotettuja ja hienonnettuja.\n3. Kuumenna öljytty pannu keskilämmölle. Paista taikina ohuina annoksina; käännä, kun reunat kuivuvat ja pinta alkaa asettua.\n4. Vatkaa kikhernejauho ja vesi tasaiseksi taikinaksi ja anna levätä 20 minuuttia. Lisää hienonnettu rosmariini ja kaada öljyttyyn vuokaan. Lisää viipaloidut oliivit ja tomaatti. Paista 220-asteisessa uunissa, kunnes pinta on kullanruskea ja keskusta hyytynyt.";
  const correctedSteps = "1. Kuumenna uuni 220 °C:seen (kiertoilmalla 200 °C). Voitele noin 20–22 cm:n matala uuninkestävä vuoka reseptin paistoöljyllä.\n2. Vatkaa kikhernejauho ja 150 ml vettä tasaiseksi taikinaksi. Anna taikinan turvota 20 minuuttia.\n3. Hienonna rosmariini ja sekoita se taikinaan. Viipaloi tomaatti ja oliivit. Lisää taikinaan suolaa maun mukaan.\n4. Kaada taikina vuokaan ja levitä tomaattiviipaleet sekä oliivit pinnalle. Paista uunin keskitasolla noin 20–25 minuuttia, kunnes pinta saa väriä ja keskusta on hyytynyt.\n5. Anna levätä noin 5 minuuttia ennen kuin leikkaat farinatan kahteen annokseen.";
  const current = readRepo(recipePath);
  assert([historical, correctedRecipeTextFrom(historical, previousSteps, correctedSteps)].includes(current),
    'Current farinata must be either the original or exact reviewed oven correction');
  assert(historical.includes(previousSteps));
  const corrected = correctedRecipeTextFrom(historical, previousSteps, correctedSteps);
  assert.notEqual(corrected, historical);
  assert.equal(textHash(historical), '1b15fd29f9d833b84289c2d1345e27a0110c4bda7044ed6939d581ede947d237');
  assert.equal(textHash(corrected), '1f065d830bd5f4018b69d2298cb4ef9a5286903866d85538aa5d4f3d66a5e90d');
  assert.equal(historicalFarinataForApprovedPanVersion(recipePath, corrected), historical);

  const { bundle, authorization } = JSON.parse(readRepo('docs/nutrition/gk100-approved-releases/eighteen.json'));
  const sealedRead = (file: string) => file === recipePath ? corrected : readRepo(file);
  const variants = verifyReleaseBundle(bundle, authorization, sealedRead);
  assert.equal(variants.length, 18);
  assert.equal(variants.find((variant) => variant.recipeId === 'valimerellinen-farinata-aamupalaksi')?.point, 8.4875);
  assert.throws(() => verifyReleaseBundle(bundle, authorization,
    file => file === recipePath ? corrected.replace('time_total_min: 55', 'time_total_min: 56') : readRepo(file)),
  /GK100_RELEASE_CANDIDATE_CHANGED/);
  assert.throws(() => verifyReleaseBundle(bundle, authorization,
    file => file === recipePath ? corrected.replace('  - amount: 100', '  - amount: 101') : readRepo(file)),
  /GK100_RELEASE_CANDIDATE_CHANGED/);
  assert.throws(() => verifyReleaseBundle(bundle, authorization,
    file => file === recipePath ? corrected + ' Unreviewed cooking modification' : readRepo(file)),
  /GK100_RELEASE_CANDIDATE_CHANGED/);
  assert.equal(historicalFarinataForApprovedPanVersion(recipePath, corrected + ' Unreviewed cooking modification'),
    corrected + ' Unreviewed cooking modification');
});

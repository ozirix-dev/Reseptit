// Private editorial preparation. Returns values in memory, without file, Git or publication writes.
import { recipeFrontmatterSchema } from '../src/content/schema.ts';
import { makeTemplate } from './new-recipe-preflight.mjs';

const directories = { alkuruoka: 'alkuruoat', paaruoka: 'paaruoat', jalkiruoka: 'jalkiruoat',
  leivonnainen: 'leivonnaiset', aamupala: 'aamupalat', valipala: 'valipalat' };

function hasText(value) {
  // Test presence only. Preserve the original spelling and formatting characters in real words.
  return typeof value === 'string' && /[^\p{White_Space}\p{Cf}\p{Default_Ignorable_Code_Point}\p{Cc}]/u.test(value);
}

function markdownText(value) {
  // User text is ordinary prose, never a heading, embedded image, raw HTML or active link.
  return value.trim().replace(/\s+/gu, ' ').replace(/[!-/:-@\[-`{-~]/g, '\\$&');
}

function yamlValue(value) {
  return JSON.stringify(value).replace(/[\u0085\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

export async function preparePrivateRecipeDraft(client, token, receipt, identity = null) {
  // Always recheck approval and binding before returning content, including on replay.
  const handoff = await client.prepareHandoff(token, receipt, identity);
  const { draft, identity: assigned } = handoff;
  const missing = [];
  if (!assigned) missing.push('identity');
  if (!hasText(draft.title)) missing.push('title');
  if (draft.servings == null) missing.push('servings');
  if (!draft.ingredients.length || draft.ingredients.some(row => !hasText(row.item))) missing.push('ingredients');
  if (!draft.instructions.length || draft.instructions.some(step => !hasText(step))) missing.push('instructions');
  if (missing.length) return { handoff, missing, source: null, review: null };

  const metadata = recipeFrontmatterSchema.parse({
    ...assigned, title: draft.title, language: 'fi', status: 'draft', servings: draft.servings,
    ingredients: draft.ingredients.map(({ item, unit, amount }) => ({ item, unit, amount: amount ?? null })),
    carbs_net_per_serving_g: null, carbs_total_per_serving_g: null, protein_per_serving_g: null, fat_per_serving_g: null,
  });
  const header = Object.entries(metadata).map(([key, value]) => key + ': ' + yamlValue(value)).join('\n');
  const steps = draft.instructions.map((value, index) => String(index + 1) + '. ' + markdownText(value));
  const source = ['---', header, '---', '', '# ' + markdownText(draft.title), '', '## Valmistus', '', ...steps, ''].join('\n');
  const path = 'reseptit/' + directories[metadata.category] + '/' + metadata.recipe_id + '.md';
  const review = makeTemplate(path, source);
  // An editorial suggestion establishes neither origin nor public distribution rights.
  review.origin = { kind: null, sources: [] };
  return { handoff, missing, source, review };
}

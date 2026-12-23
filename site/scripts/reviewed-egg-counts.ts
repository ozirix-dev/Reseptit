// The grams remain the canonical nutrition/GK input. Counts are recipe-specific.
type ReviewedEggCount = readonly [grams: number, count: number, showEdibleWeight?: true];

// Show the verified weight for whole egg rows that match the released GK input.
export const reviewedEggCounts: Readonly<Record<string, Readonly<Partial<Record<number, ReviewedEggCount>>>>> = {
  "avokado-perunasampylat": { 2: [100, 2], 6: [17, 1] },
  "bataatti-banaanileipa": { 2: [100, 2] },
  "bataattiletut": { 1: [100, 2] },
  "belgialainen-proteiini-vohveli": { 2: [165, 3] },
  "hampurilaissampylat-moomie": { 3: [55, 1] },
  "indonesialainen-nasi-goreng-aamiaisriisi-punnittu-v2": { 1: [100, 2] },
  "indonesialainen-nasi-uduk-aamiaisella": { 2: [110, 2, true] },
  "jauhelihapihvit-vhh-kermakastikkeella": { 1: [55, 1] },
  "kai-jiew-vhh": { 0: [440, 8] },
  "kanapyorykat-tomaattikastike": { 1: [55, 1, true] },
  "karibia-callaloo-munakas": { 2: [110, 2, true] },
  "karnivore-jauhelihakulho-munalla": { 1: [110, 2] },
  "karnivore-steak-and-eggs": { 1: [220, 4] },
  "kaurakeksit": { 2: [100, 2] },
  "khao-kha-moo-vhh": { 10: [220, 4] },
  "kiinalainen-bao-munalla-punnittu-v2": { 6: [100, 2] },
  "korealainen-kimchi-jeon-aamiaiseksi": { 7: [50, 1] },
  "korealainen-mandu-keitto-aamiaiseksi-punnittu-v2": { 9: [55, 1] },
  "lahi-ita-kikherne-shakshuka": { 0: [110, 2, true] },
  "lahi-ita-menemen-sumakilla": { 0: [110, 2] },
  "lahi-ita-zaatar-munat": { 0: [110, 2] },
  "lanttulaatikko-kermainen": { 3: [55, 1, true] },
  "linssimakaronilaatikko": { 3: [110, 2] },
  "makea-banaanimunakas": { 1: [100, 2] },
  "malesialainen-nasi-lemak-aamiaisella": { 2: [110, 2, true] },
  "meksikolainen-chilaquiles-verdes": { 8: [100, 2] },
  "meksikolainen-huevos-a-la-mexicana": { 0: [110, 2, true] },
  "meksikolainen-paputostada-aamupalaksi": { 2: [100, 2] },
  "menemen": { 0: [220, 4] },
  "munakasmuffinit": { 0: [275, 5, true] },
  "munakokkeli": { 0: [220, 4, true] },
  "munatacot-huevos-rancheros": { 0: [220, 4] },
  "pad-kra-pao-vhh": { 2: [220, 4] },
  "pad-see-ew-vhh-konjac": { 3: [165, 3] },
  "pad-thai-vhh-konjac": { 2: [165, 3] },
  "paprikauunimunakkaat": { 1: [220, 4, true] },
  "parsakaali-sinihomejuustofrittata": { 3: [330, 6, true] },
  "perunarieskat-ohrajauhoilla": { 1: [55, 1] },
  "pinaatti-raejuustopaistos": { 1: [200, 4] },
  "pohjoisafrikkalainen-harissa-shakshuka": { 0: [110, 2, true] },
  "pohjoisafrikkalainen-lablabi": { 3: [110, 2, true] },
  "proteiinivihannes-sose": { 6: [165, 3] },
  "raejuusto-uunimunakas": { 0: [550, 10, true] },
  "raejuustobagelit-ilman-kohotusta": { 4: [55, 1] },
  "raejuustopizza-kaurajauhopohjalla": { 1: [110, 2] },
  "shakshuka": { 0: [220, 4] },
  "suklaa-raejuustokakku": { 2: [100, 2] },
  "thai-kai-jiao-yrteilla": { 0: [110, 2, true] },
  "tomaatti-kananmuna-wokki": { 0: [220, 4] },
  "tonnikalamunakkaat-uunissa": { 0: [220, 4, true] },
  "tortilla-de-patatas": { 2: [330, 6, true] },
  "uunimuna-avokadot": { 1: [200, 4, true] },
  "uunimunat-pinaatilla": { 0: [220, 4, true] },
  "valimerellinen-tortilla-espanola-aamupalaksi": { 0: [110, 2, true] },
  "vhh-kaalilaatikko": { 4: [110, 2, true] },
  "vhh-korvapuustit": { 4: [55, 1], 8: [55, 1] },
  "vhh-letut": { 0: [220, 4] },
  "vhh-lihamureke": { 2: [110, 2, true] },
  "vietnamilainen-banh-bao-kananmunalla-punnittu-v2": { 9: [50, 1] },
  "yangzhou-paistettu-riisi": { 1: [110, 2, true] },
};

// Pilot: display these whole-egg rows as shell-free grams rounded to the recipe-specific
// step for each displayed batch size. The canonical gram row, nutrition calculations and
// GK inputs remain untouched. Keep [canonical grams, rounding step] separate: they are
// different quantities and must never be inferred from each other.
// Small-batch relative display error is pinned by egg-gram-pilot.test.ts: worst cases are
// 4 % (bataatti-mustikkakakku), 0 % (punajuuri-suklaakakku) and 10 % (bataattibrowniet at
// 1–2 servings). A new row may not exceed the tested 10 % bound without explicit review.
type RoundedEggGramRow = readonly [grams: number, roundingStepG: number];
export const roundedEggGramRows: Readonly<Record<string, Readonly<Partial<Record<number, RoundedEggGramRow>>>>> = {
  "bataatti-mustikkakakku": { 1: [250, 5] },
  "punajuuri-suklaakakku": { 1: [200, 5] },
  "bataattibrowniet": { 1: [100, 5] },
};

export const weighedEggRows: Readonly<Record<string, readonly number[]>> = {
  "briossisampylat-joshua-weissman": [8, 9, 11],
  "kevyet-briossisampylat-clever-carrot": [6, 9],
  "malesialainen-roti-jala-currykanalla-punnittu-v2": [2],
  "pohjoisafrikkalainen-maakouda-punnittu-v2": [1],
  "valimerellinen-appelsiini-aamiaiskakku-punnittu-v2": [3],
};

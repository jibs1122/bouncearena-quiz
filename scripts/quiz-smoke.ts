import assert from 'node:assert/strict';
import { TRAMPOLINES as COMPARE_ROWS } from '@/data/trampolines';
import { getLink, isAffiliateLink } from '@/lib/links';
import { buildQuestions } from '@/lib/quiz';
import {
  ageGroups,
  backyardSizes,
  budgetOrder,
  budgetRanges,
  buildSummaryText,
  encodeAnswers,
  getRecommendedSizeDisplay,
  getPartnerPick,
  getRecommendations,
  jumperCounts,
  parseAnswers,
  PARTNER_BRANDS,
  PARTNER_PICK_MARGIN,
  resolveTrampolineForAnswers,
  scoreSize,
  scoreUsers,
  selectMatchReasons,
  shapeChoices,
  springChoices,
  standardsChoices,
  type QuizAnswers,
  type ScoredTrampoline,
  modelKey,
} from '@/lib/scoring';
import {
  compareMatchers,
  getEligibleTrampolines,
  trampolines,
  YARD_MAX_FOOTPRINT_CM,
  type Trampoline,
} from '@/lib/trampolines';

// ─── Scenario printout ────────────────────────────────────────────────────────

const baseAnswers: QuizAnswers = {
  country: 'AU',
  backyardSize: 'medium',
  ages: 'not-sure',
  jumpers: 'not-sure',
  shape: 'no-preference',
  budget: ['flexible'],
  springType: 'not-sure',
  standards: 'no',
};

const scenarios: Array<{ name: string; answers: QuizAnswers }> = [
  { name: 'Young kids, medium yard', answers: { ...baseAnswers, ages: 'under-8', jumpers: '1-2' } },
  { name: 'Young kids, small yard, under $1,000', answers: { ...baseAnswers, backyardSize: 'small', ages: 'under-8', budget: ['500-1000'] } },
  { name: 'Kids 8–12, medium yard, round, $1,000–$1,500', answers: { ...baseAnswers, ages: '8-12', jumpers: '3-plus', shape: 'round', budget: ['1000-1500'] } },
  { name: 'Teens, large yard', answers: { ...baseAnswers, backyardSize: 'large', ages: 'teens', jumpers: '3-plus' } },
  { name: 'Teens, large yard, $1,500–$2,500', answers: { ...baseAnswers, backyardSize: 'large', ages: 'teens', budget: ['1500-2500'] } },
  { name: 'One kid, large yard', answers: { ...baseAnswers, backyardSize: 'large', ages: 'mixed', jumpers: '1-2' } },
  { name: 'Mixed ages, long-narrow yard', answers: { ...baseAnswers, backyardSize: 'long-narrow', ages: 'mixed', budget: ['1000-1500'] } },
  { name: 'Teens, springless, standard required', answers: { ...baseAnswers, backyardSize: 'large', ages: 'teens', springType: 'springless', standards: 'yes' } },
  { name: 'Kids 8–12, traditional, standard required, $1,000–$1,500', answers: { ...baseAnswers, ages: '8-12', budget: ['1000-1500'], springType: 'traditional', standards: 'yes' } },
  { name: 'Skipped everything', answers: { ...baseAnswers, backyardSize: 'not-sure' } },
];

for (const scenario of scenarios) {
  const results = getRecommendations(scenario.answers);
  console.log(`\n## ${scenario.name}`);
  console.log(buildSummaryText(scenario.answers));
  if (results.length === 0) console.log('No results');
  for (const [index, result] of results.entries()) {
    console.log(
      `${index + 1}. ${result.brand} ${result.displayName} | ${result.springType} ${result.shape} | score=${result.rawScore} | $${result.priceFrom} | ${result.recommendedSizeDisplay}`,
    );
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function requireQuizModel(slug: string): Trampoline {
  const trampoline = trampolines.find((candidate) => candidate.slug === slug);
  assert.ok(trampoline, `Expected quiz model ${slug}`);
  return trampoline;
}

function asScored(trampoline: Trampoline, answers: QuizAnswers): ScoredTrampoline {
  return {
    ...trampoline,
    rawScore: 1,
    finalScore: 1,
    recommendedSizeDisplay: getRecommendedSizeDisplay(trampoline, answers.backyardSize, answers.jumpers),
  };
}

const top = (answers: QuizAnswers) => getRecommendations(answers);

function catalogueRows(trampoline: Trampoline) {
  const matcher = compareMatchers[trampoline.slug];
  return COMPARE_ROWS.filter((row) =>
    row.brand === matcher.brand
      && row.model === matcher.model
      && (!matcher.size || row.size === matcher.size),
  );
}

/** Real overall footprint (cm) of the size a result card recommends. */
function recommendedFootprintCm(result: ScoredTrampoline): number {
  if (result.sizeOptions?.length) {
    const option = result.sizeOptions.find((candidate) => candidate.displayLabel === result.recommendedSizeDisplay);
    assert.ok(option, `${result.slug}: "${result.recommendedSizeDisplay}" is not one of its sizes`);
    return option.footprintCm;
  }
  assert.equal(result.footprintsCm.length, 1, `${result.slug}: multi-size model needs size options`);
  return result.footprintsCm[0];
}

// ─── Catalogue integrity ──────────────────────────────────────────────────────

assert.ok(
  !trampolines.some((trampoline) => trampoline.slug === 'springfree-jumbo-square'),
  'The obsolete Springfree Jumbo Square must not be recommendable',
);
assert.ok(
  !('springfree-jumbo-square' in compareMatchers),
  'The obsolete Springfree Jumbo Square matcher must stay removed',
);

for (const trampoline of trampolines) {
  const matcher = compareMatchers[trampoline.slug];
  assert.ok(matcher, `${trampoline.slug} must map to Aus-tab catalogue rows`);
  const rows = COMPARE_ROWS.filter((row) =>
    row.brand === matcher.brand
      && row.model === matcher.model
      && (!matcher.size || row.size === matcher.size),
  );
  assert.ok(rows.length > 0, `${trampoline.slug} must resolve to at least one Aus-tab row`);

  const prices = rows.flatMap((row) => row.priceAud === null ? [] : [row.priceAud]);
  assert.ok(prices.length > 0, `${trampoline.slug} must resolve to an Aus-tab price`);
  assert.equal(trampoline.priceFrom, Math.min(...prices), `${trampoline.slug} price must come from the Aus tab`);
  assert.equal(
    trampoline.meetsAUStandards,
    rows.every((row) => row.meetsAuStd),
    `${trampoline.slug} standard status must come from the Aus tab`,
  );
}

const flare = requireQuizModel('vuly-flare');
const expectedFlareLabels = COMPARE_ROWS
  .filter((row) => row.brand === 'Vuly' && row.model === 'Flare')
  .map((row) => `${row.size} (${row.overallDiamCm}cm overall)`);
assert.deepEqual(
  flare.sizeOptions?.map((option) => option.displayLabel),
  expectedFlareLabels,
  'Flare recommendations must use the current M/L catalogue sizes',
);
assert.equal(getRecommendedSizeDisplay(flare, 'medium'), expectedFlareLabels[0]);
assert.equal(getRecommendedSizeDisplay(flare, 'large'), expectedFlareLabels.at(-1));

// ─── Yard fit uses the real footprint ─────────────────────────────────────────

// The Flare M is 340cm overall, more than the 2.4–3m a small yard has room for.
for (const jumpers of jumperCounts) {
  assert.ok(scoreSize(flare, 'small', jumpers) <= -100, `The Flare must never be shown for a small yard (${jumpers})`);
}

for (const trampoline of trampolines) {
  const rows = catalogueRows(trampoline);
  const footprints = rows.map((row) =>
    Math.max(...[row.overallDiamCm, row.overallLenCm, row.overallWidCm].filter((value): value is number => value !== null)),
  );
  assert.deepEqual(
    [...trampoline.footprintsCm].sort((a, b) => a - b),
    [...footprints].sort((a, b) => a - b),
    `${trampoline.slug}: footprints must come from the Aus-tab overall sizes`,
  );
  for (const yard of ['small', 'medium'] as const) {
    const fits = footprints.some((cm) => cm <= YARD_MAX_FOOTPRINT_CM[yard]);
    if (!fits) {
      assert.ok(!trampoline.fitsYard[yard], `${trampoline.slug}: marked as fitting a ${yard} yard but every size is too big`);
      for (const jumpers of jumperCounts) {
        assert.ok(scoreSize(trampoline, yard, jumpers) <= -100, `${trampoline.slug}: too big for a ${yard} yard`);
      }
    } else {
      const answers: QuizAnswers = { ...baseAnswers, backyardSize: yard };
      const cm = recommendedFootprintCm(asScored(trampoline, answers));
      assert.ok(cm <= YARD_MAX_FOOTPRINT_CM[yard], `${trampoline.slug}: recommended size (${cm}cm) is too big for a ${yard} yard`);
    }
  }
}

// ─── Size labels match the catalogue ──────────────────────────────────────────

const metricLabel = (size: string) => size.replace(/\s+m\b/g, 'm').replace(/\s*x\s*/i, ' × ');
const feetLabel = (size: string) => size.replace(/\s+ft$/i, 'ft').replace(/\s*x\s*/i, '×');
for (const trampoline of trampolines) {
  const rows = catalogueRows(trampoline);
  if (trampoline.sizeOptions) {
    assert.deepEqual(
      trampoline.sizeOptions.map((option) => option.displayLabel),
      rows.map((row) =>
        /^([SMLX]+|Junior)$/i.test(row.size) ? `${row.size} (${row.overallDiamCm}cm overall)` : feetLabel(row.size),
      ),
      `${trampoline.slug}: size labels must match the Aus-tab sizes`,
    );
    continue;
  }
  assert.equal(rows.length, 1, `${trampoline.slug}: a model without size options must be a single size`);
  const [row] = rows;
  const expected = /\bm$/.test(row.size) ? metricLabel(row.size) : feetLabel(row.size);
  assert.ok(
    trampoline.displaySize.includes(expected),
    `${trampoline.slug}: label "${trampoline.displaySize}" does not match the Aus-tab size "${row.size}"`,
  );
}
for (const trampoline of trampolines.filter((candidate) => candidate.brand === 'Vuly')) {
  assert.doesNotMatch(trampoline.displaySize, /\d\s*ft\b/i, `${trampoline.slug}: Vuly sizes are lettered, not feet`);
}
const ultra2 = requireQuizModel('vuly-ultra-2');
assert.equal(Math.min(...ultra2.sizes), 9.4, 'The smallest Vuly (Ultra 2 S, 288cm) is about 9.4ft');
assert.equal(getRecommendedSizeDisplay(ultra2, 'small', '1-2'), 'S (288cm overall)');

// ─── Questions ────────────────────────────────────────────────────────────────

for (const country of ['AU', 'US'] as const) {
  const questions = buildQuestions(country);
  assert.deepEqual(
    questions.map((question) => question.id),
    ['backyardSize', 'users', 'shape', 'budget', 'springType', 'standards'],
    'Use-case-first order: yard, who, shape, budget, then spring type and standards last',
  );
  for (const question of questions) {
    assert.ok(question.type === 'single' || question.type === 'pair', `${question.id} must be tap-to-advance`);
  }
  assert.ok(questions.at(-1)?.submitsQuiz, 'The last question must submit on tap');
  assert.equal(questions.filter((question) => question.submitsQuiz).length, 1, 'Only the last question submits');
  assert.match(questions.at(-1)!.title, /^Does it need to meet/, 'Standards question wording');
  assert.ok(
    !JSON.stringify(questions[0]).match(/\d+\s?ft\b/),
    'The backyard question must use metres, not feet',
  );
  const shapeLinks = questions[2].links?.items ?? [];
  assert.ok(
    shapeLinks.some((link) => link.href.includes('webandwarehouse.com.au/blog/posts/round-vs-rectangle') && link.href.includes('tracking=6a9550e65374c')),
    'The shape question must link the Web and Warehouse guide with the tracking ID',
  );
}
assert.ok(getLink('webandwarehouse-round-vs-rectangle', 'AU'));

// ─── Who will use it ──────────────────────────────────────────────────────────

const youngMedium = top({ ...baseAnswers, ages: 'under-8' });
assert.equal(youngMedium[0]?.springType, 'springless', 'Kids under 8 must get a springless top match');
assert.ok(
  youngMedium.filter((result) => result.springType === 'springless').length >= 2,
  'Kids under 8 must see mostly springless models',
);
assert.ok(
  youngMedium.some((result) => result.brand === 'Springfree') && youngMedium.some((result) => result.brand === 'Vuly'),
  'Kids under 8 must see springless Springfree and Vuly models',
);

const middleRound = top({ ...baseAnswers, ages: '8-12', shape: 'round', budget: ['1000-1500'] });
assert.ok(middleRound[0]?.advancedSafety, 'Kids 8–12 must get a safety design first');
assert.equal(
  scoreUsers(requireQuizModel('springfree-medium-round'), '8-12'),
  scoreUsers(requireQuizModel('vuly-ultra-2'), '8-12'),
  'Kids 8–12 must not mark a springless safety design below a spring one',
);

const teensLarge = top({ ...baseAnswers, backyardSize: 'large', ages: 'teens' });
assert.ok(
  teensLarge[0] && ['rectangle', 'square'].includes(teensLarge[0].shape),
  'Teens must get a rectangle or square top match',
);

// Ages only nudge: a stated shape still wins.
const teensRound = top({ ...baseAnswers, backyardSize: 'large', ages: 'teens', shape: 'round' });
assert.ok(teensRound.length > 0 && teensRound.every((result) => result.shape === 'round' || result.shape === 'oval'));

// ─── Number of jumpers and size ───────────────────────────────────────────────

const thunder2 = requireQuizModel('vuly-thunder-2');
assert.equal(getRecommendedSizeDisplay(thunder2, 'large', '1-2'), 'M (349cm overall)', '1–2 jumpers in a large yard get the M');
assert.equal(getRecommendedSizeDisplay(thunder2, 'large', '3-plus'), 'L (409cm overall)', '3+ jumpers in a large yard get the L');
assert.ok(scoreSize(thunder2, 'small', '3-plus') <= -100, 'The smallest Thunder 2 (349cm) is too big for a small yard');

// The Jumpflex Hero 12ft is 410cm overall, so it counts as a large-yard size;
// the OZ Summit 12ft (366cm) is the medium-size comparison.
const summit12 = requireQuizModel('oz-summit-12ft');
const hero12 = requireQuizModel('jumpflex-hero-12ft');
const hero15 = requireQuizModel('jumpflex-hero-15ft');
assert.ok(
  scoreSize(summit12, 'large', '1-2') > scoreSize(hero15, 'large', '1-2'),
  'One or two jumpers in a large yard must prefer a medium size over a 15ft',
);
assert.ok(
  scoreSize(hero15, 'large', '3-plus') > scoreSize(summit12, 'large', '3-plus'),
  'Three or more jumpers in a large yard must prefer the bigger trampoline',
);
assert.ok(scoreSize(summit12, 'large', '1-2') > 0, 'A medium trampoline still fits a large yard');
assert.ok(scoreSize(hero12, 'medium', '1-2') <= -100, 'A 410cm trampoline must never be shown for a medium yard');
assert.ok(scoreSize(hero15, 'small', '1-2') <= -100, 'A 15ft must never be shown for a small yard');
for (const yard of backyardSizes) {
  assert.ok(
    scoreSize(requireQuizModel('springfree-mini-round'), yard, '3-plus') <= -100,
    `A 6ft trampoline is out for 3+ jumpers (${yard} yard)`,
  );
}
assert.equal(
  scoreSize(requireQuizModel('jumpflex-mega-19ft'), 'not-sure', 'not-sure'),
  scoreSize(requireQuizModel('jumpflex-hero-12ft'), 'not-sure', 'not-sure'),
  '"Not sure" on yard size must show all sizes',
);

const oneKidLarge = top({ ...baseAnswers, backyardSize: 'large', ages: 'mixed', jumpers: '1-2' });
assert.ok(
  oneKidLarge.every((result) => !/1[5-9]ft|1[5-9]\b/.test(result.recommendedSizeDisplay)),
  'One or two jumpers in a large yard must not be pointed at 15ft+ trampolines',
);

// ─── Spring type and standards ────────────────────────────────────────────────

const aconAir = requireQuizModel('acon-air-gen2');
assert.deepEqual(
  resolveTrampolineForAnswers(aconAir, baseAnswers).sizeOptions?.map((option) => option.displayLabel),
  ['12ft', '14ft', '15ft'],
  'ACON Air should retain every size when the standard is not required',
);
const standardsAcon = resolveTrampolineForAnswers(aconAir, { ...baseAnswers, standards: 'yes' });
assert.deepEqual(
  standardsAcon.sizeOptions?.map((option) => option.displayLabel),
  ['14ft', '15ft'],
  'ACON Air 12ft must be excluded when the Australian standard is required',
);
assert.equal(
  standardsAcon.priceFrom,
  Math.min(...(standardsAcon.sizeOptions ?? []).map((option) => option.priceAud)),
);

for (const springType of ['traditional', 'springless'] as const) {
  const results = top({ ...baseAnswers, ages: 'under-8', springType });
  assert.ok(
    results.length > 0 && results.every((result) => result.springType === springType || result.closeMatch),
    `springType=${springType} must filter, apart from labelled close matches`,
  );
}
assert.ok(
  top({ ...baseAnswers, backyardSize: 'large', standards: 'yes' }).every((result) => result.meetsAUStandards),
  'A required Australian standard must leave out non-compliant models',
);

// ─── Match reasons ────────────────────────────────────────────────────────────

const jumpflexFlex10 = requireQuizModel('jumpflex-flex-10ft');
const flexAnswers: QuizAnswers = { ...baseAnswers, backyardSize: 'small', budget: ['500-1000'] };
assert.ok(
  selectMatchReasons(asScored(jumpflexFlex10, flexAnswers), flexAnswers, 'AU').includes(
    `From $${jumpflexFlex10.priceFrom.toLocaleString('en-AU')} AUD, within your selected budget range`,
  ),
  'Budget reasons must use the current Aus-tab price',
);

const overBudgetOz = requireQuizModel('oz-summit-8ft');
const overAnswers: QuizAnswers = { ...baseAnswers, backyardSize: 'small', budget: ['under-500'] };
assert.ok(
  !selectMatchReasons(asScored(overBudgetOz, overAnswers), overAnswers, 'AU').some((reason) =>
    /selected budget|under \$500/i.test(reason),
  ),
  'An over-budget recommendation must never claim to fit the selected budget',
);

const thunderAnswers: QuizAnswers = { ...baseAnswers, backyardSize: 'large', ages: 'under-8', jumpers: '1-2' };
const thunderReasons = selectMatchReasons(asScored(thunder2, thunderAnswers), thunderAnswers, 'AU');
assert.ok(thunderReasons.includes(thunder2.matchReasons.springless!), 'Under-8 reason must mention springless');
assert.ok(
  thunderReasons.includes('Recommended size: M (349cm overall) for 1 or 2 jumpers in a large yard'),
  'Size reason must match the recommended size',
);
assert.equal(new Set(thunderReasons).size, thunderReasons.length, 'Reasons must not repeat');

// Teens see the rectangle reason without choosing a shape, so it can't say they asked for one.
for (const trampoline of trampolines) {
  for (const reason of Object.values(trampoline.matchReasons)) {
    assert.doesNotMatch(reason, /you asked for/i, `${trampoline.slug}: reason claims an answer the reader may not have given`);
  }
}

// ─── URLs ─────────────────────────────────────────────────────────────────────

const roundTrip: QuizAnswers = { ...baseAnswers, ages: 'teens', jumpers: '3-plus', shape: 'rectangle', budget: ['1500-2500'], springType: 'springless', standards: 'yes' };
assert.deepEqual(parseAnswers(new URLSearchParams(encodeAnswers(roundTrip))), roundTrip);

const legacy = parseAnswers(
  new URLSearchParams(
    'country=AU&backyardSize=medium&shape=round&standards=yes&safetyFeatures=essential&springType=springless&budget=1000-1500,1500-2500&priorities=durability',
  ),
);
assert.ok(legacy, 'Results URLs from the old 7-question quiz must still parse');
assert.equal(legacy.ages, 'not-sure');
assert.equal(legacy.springType, 'springless', 'Old URLs keep their spring type');
assert.equal(legacy.standards, 'yes', 'Old URLs keep their standards answer');
assert.deepEqual(legacy.budget, ['1000-1500', '1500-2500']);
assert.equal(parseAnswers(new URLSearchParams('country=AU&backyardSize=medium&ages=toddlers&budget=flexible')), null);

// ─── Every answer combination ─────────────────────────────────────────────────

let combinations = 0;
const partnerCounts = new Map<string, number>();
const partnerReasons = new Set<string>();
let partnerRepeats = 0;
const empty: string[] = [];
for (const country of ['AU', 'US'] as const) {
  const pool = new Set(getEligibleTrampolines(country).map((trampoline) => trampoline.id));
  for (const backyardSize of backyardSizes) {
    for (const ages of ageGroups) {
      for (const jumpers of jumperCounts) {
        for (const shape of shapeChoices) {
          for (const budgetId of budgetOrder) {
          for (const springType of springChoices) {
          for (const standards of standardsChoices) {
            const answers: QuizAnswers = { country, backyardSize, ages, jumpers, shape, budget: [budgetId], springType, standards };
            const results = getRecommendations(answers);
            const label = `${country} ${backyardSize}/${ages}/${jumpers}/${shape}/${budgetId}/${springType}/${standards}`;
            combinations += 1;

            assert.ok(results.length <= 3, `${label}: at most 3 results`);
            if (country === 'AU') assert.equal(results.length, 3, `${label}: AU always gets 3 results`);
            assert.equal(new Set(results.map((result) => result.id)).size, results.length, `${label}: no duplicates`);
            assert.equal(new Set(results.map(modelKey)).size, results.length, `${label}: each model appears once, not in two sizes`);

            for (const result of results) {
              assert.ok(pool.has(result.id), `${label}: ${result.id} must be sold in ${country}`);
              assert.ok(getLink(result.slug, country), `${label}: ${result.slug} needs a link`);
              assert.ok(result.recommendedSizeDisplay, `${label}: ${result.slug} needs a size`);
              const notes = result.closeMatch ?? [];
              const shapeOk =
                shape === 'round' ? ['round', 'oval'].includes(result.shape)
                : shape === 'rectangle' ? ['rectangle', 'square'].includes(result.shape)
                : true;
              assert.ok(shapeOk || notes.some((note) => note.startsWith('Not ')), `${label}: ${result.slug} shape miss must be labelled`);
              if (budgetId !== 'flexible' && result.priceFrom > budgetRanges[budgetId][1]) {
                assert.ok(notes.includes('Over your budget'), `${label}: ${result.slug} over budget must be labelled`);
              }
              if (backyardSize === 'small') assert.ok(result.fitsYard.small, `${label}: ${result.slug} too big`);
              if (backyardSize === 'medium') assert.ok(result.fitsYard.small || result.fitsYard.medium, `${label}: ${result.slug} too big`);
              if (backyardSize === 'small' || backyardSize === 'medium') {
                const cm = recommendedFootprintCm(result);
                assert.ok(cm <= YARD_MAX_FOOTPRINT_CM[backyardSize], `${label}: ${result.slug} ${result.recommendedSizeDisplay} (${cm}cm) too big`);
              }
              assert.ok(selectMatchReasons(result, answers, country).length > 0, `${label}: ${result.slug} reasons`);
              if (jumpers === '3-plus') {
                assert.ok(
                  Math.max(...result.sizes) >= (backyardSize === 'small' ? 8 : 9),
                  `${label}: ${result.slug} is too small for 3+ jumpers`,
                );
              }
              if (springType !== 'not-sure' && result.springType !== springType) {
                assert.ok(notes.some((note) => /springs|Springless/.test(note)), `${label}: ${result.slug} spring miss must be labelled`);
              }
              if (notes.length === 0 && springType !== 'not-sure') assert.equal(result.springType, springType, `${label}: spring type`);
              if (standards === 'yes') {
                assert.ok(country === 'US' ? result.meetsUSStandards : result.meetsAUStandards, `${label}: ${result.slug} standard`);
              }
            }

            // Full matches lead, highest score first; labelled close matches follow.
            for (let index = 1; index < results.length && !results[index].closeMatch; index += 1) {
              assert.ok(results[index - 1].rawScore >= results[index].rawScore, `${label}: results must be in score order`);
            }

            // The partner pick sits below the top 3 and never repeats a model from it.
            const partner = getPartnerPick(answers, results);
            if (partner) {
              const { entry, reasons, whyNotTop3 } = partner;
              const shownBrands = results.map((result) => result.brand);
              assert.ok(PARTNER_BRANDS.some((brand) => brand === entry.brand), `${label}: ${entry.brand} is not a partner`);
              assert.equal(country, 'AU', `${label}: the partner slot is Australia only`);
              assert.ok(!results.some((result) => modelKey(result) === modelKey(entry)), `${label}: partner model already in the top 3`);
              if (shownBrands.includes(entry.brand)) partnerRepeats += 1;
              assert.ok(!shownBrands.includes(entry.brand), `${label}: partner brand ${entry.brand} is already in the top 3`);
              assert.ok(entry.rawScore <= results[2].rawScore, `${label}: partner outscores the third match`);
              assert.doesNotMatch(whyNotTop3, /already has a/, `${label}: partner copy must not refer to a brand in the top 3`);
              assert.ok(results[2].rawScore - entry.rawScore <= PARTNER_PICK_MARGIN, `${label}: partner is not a near miss`);
              assert.ok(isAffiliateLink(entry.slug) && getLink(entry.slug, country), `${label}: ${entry.slug} needs a partner link`);
              assert.ok(reasons.length > 0 && whyNotTop3, `${label}: ${entry.slug} partner copy`);
              if (shape === 'rectangle') assert.ok(['rectangle', 'square'].includes(entry.shape), `${label}: partner shape`);
              if (shape === 'round') assert.ok(['round', 'oval'].includes(entry.shape), `${label}: partner shape`);
              if (springType !== 'not-sure') assert.equal(entry.springType, springType, `${label}: partner spring type`);
              if (standards === 'yes') assert.ok(entry.meetsAUStandards, `${label}: partner standard`);
              if (budgetId !== 'flexible') assert.ok(entry.priceFrom <= budgetRanges[budgetId][1], `${label}: partner budget`);
              if (backyardSize === 'small') assert.ok(entry.fitsYard.small, `${label}: partner too big`);
              if (backyardSize === 'small' || backyardSize === 'medium') {
                assert.ok(recommendedFootprintCm(entry) <= YARD_MAX_FOOTPRINT_CM[backyardSize], `${label}: partner size too big`);
              }
              partnerReasons.add(whyNotTop3);
              const key = `${country} ${entry.brand} ${entry.displayName}`;
              partnerCounts.set(key, (partnerCounts.get(key) ?? 0) + 1);
            }
            if (results.length === 0) empty.push(label);
          }
          }
          }
        }
      }
    }
  }
}

const auEmpty = empty.filter((label) => label.startsWith('AU'));
console.log(`\nChecked ${combinations} answer combinations. Empty results: ${empty.length} (AU ${auEmpty.length}).`);
assert.equal(auEmpty.length, 0, 'Every AU answer set must return results');

console.log(`\nPartner picks from a brand already in the top 3: ${partnerRepeats}`);
assert.equal(partnerRepeats, 0, 'The partner pick must never repeat a brand from the top 3');
console.log('Partner picks:', Object.fromEntries([...partnerCounts].sort((a, b) => b[1] - a[1])));
console.log([...partnerReasons].sort().join('\n'));
assert.ok(
  PARTNER_BRANDS.every((brand) => [...partnerCounts.keys()].some((key) => key.startsWith(`AU ${brand} `))),
  'Each partner brand must be able to fill the partner slot',
);

console.log('\nQuiz accuracy assertions passed.');

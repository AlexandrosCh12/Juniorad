import { getCompanySignals } from './getCompanySignals';
import type { Company, FlexibleStartSalary, HiresJuniors } from '../types';

const SENIOR_FLAG = 'Η αγγελία απευθύνεται σε senior, lead ή principal.';
const YEARS_FLAG = 'Ζητούνται 5+ χρόνια εμπειρίας.';
const YEARS_EN_FLAG = 'Ζητούνται 5+ years εμπειρίας.';
const UNPAID_FLAG = 'Η θέση είναι απλήρωτη ή μόνο με προμήθεια.';
const LONG_LIST_FLAG = 'Η λίστα απαιτήσεων είναι πολύ μεγάλη.';

const NO_DATA_CAUTION = 'Δεν έχεις δεδομένα για την εταιρεία';
const SALARY_CAUTION = 'Ο μισθός εκκίνησης μπορεί να είναι χαμηλότερος.';
const INTERNSHIP_POSITIVE = 'Προσφέρει πρακτική άσκηση.';
const IGNORABLE = ' (πιθανώς αγνοήσιμο)';

const REASON_SCORE_AT_LEAST_60 = 'Το σκορ είναι τουλάχιστον 60.';
const REASON_SCORE_AT_LEAST_40_AND_JUNIORS =
  'Το σκορ είναι τουλάχιστον 40 και η εταιρεία προσλαμβάνει juniors.';
const REASON_SCORE_UNDER_25_NO_POSITIVES =
  'Το σκορ είναι κάτω από 25 και δεν υπάρχουν θετικά σήματα.';
const REASON_NEITHER_APPLY_NOR_SKIP =
  'Δεν ταιριάζει ούτε ο κανόνας apply ούτε ο κανόνας skip.';

function company(overrides: Partial<Company> = {}): Company {
  return {
    id: 'company-1',
    user_id: 'user-1',
    name: 'Acme',
    name_normalized: 'acme',
    hires_juniors: 'unknown',
    portfolio_over_experience: false,
    flexible_start_salary: 'unknown',
    offers_internships: false,
    source: null,
    notes: null,
    created_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('getCompanySignals', () => {
  test('treats a null company as no data and still recommends from the score', () => {
    const redFlags = [SENIOR_FLAG, UNPAID_FLAG];
    const result = getCompanySignals(null, { score: 60, red_flags: redFlags });

    expect(result.positives).toEqual([]);
    expect(result.cautions).toEqual([NO_DATA_CAUTION]);
    expect(result.adjusted_red_flags).toEqual(redFlags);
    expect(result.adjusted_red_flags).not.toBe(redFlags);
    expect(result.recommendation).toBe('apply');
    expect(result.reason).toBe(REASON_SCORE_AT_LEAST_60);

    redFlags.push(LONG_LIST_FLAG);
    expect(result.adjusted_red_flags).toEqual([SENIOR_FLAG, UNPAID_FLAG]);
  });

  test('treats an all-unknown company as no data, ignoring notes and source', () => {
    const redFlags = [SENIOR_FLAG, YEARS_FLAG];
    const result = getCompanySignals(
      company({ source: 'friend', notes: 'seems fine', name: 'Named Co' }),
      { score: 10, red_flags: redFlags },
    );

    expect(result.positives).toEqual([]);
    expect(result.cautions).toEqual([NO_DATA_CAUTION]);
    expect(result.adjusted_red_flags).toEqual(redFlags);
    expect(result.recommendation).toBe('skip');
    expect(result.reason).toBe(REASON_SCORE_UNDER_25_NO_POSITIVES);
  });

  test('marks experience flags only when the company hires juniors and prefers a portfolio', () => {
    const redFlags = [SENIOR_FLAG, UNPAID_FLAG, YEARS_FLAG, YEARS_EN_FLAG, LONG_LIST_FLAG];
    const result = getCompanySignals(
      company({ hires_juniors: 'yes', portfolio_over_experience: true }),
      { score: 50, red_flags: redFlags },
    );

    expect(result.adjusted_red_flags).toEqual([
      `${SENIOR_FLAG}${IGNORABLE}`,
      UNPAID_FLAG,
      `${YEARS_FLAG}${IGNORABLE}`,
      `${YEARS_EN_FLAG}${IGNORABLE}`,
      LONG_LIST_FLAG,
    ]);
    expect(result.positives).toEqual([]);
  });

  test.each<[HiresJuniors, boolean]>([
    ['yes', false],
    ['sometimes', true],
    ['rarely', true],
    ['unknown', true],
  ])('does not mark experience flags for hires_juniors %s and portfolio %s', (hires, portfolio) => {
    const redFlags = [SENIOR_FLAG, YEARS_FLAG, YEARS_EN_FLAG, UNPAID_FLAG, LONG_LIST_FLAG];
    const result = getCompanySignals(
      company({ hires_juniors: hires, portfolio_over_experience: portfolio }),
      { score: 50, red_flags: redFlags },
    );

    expect(result.adjusted_red_flags).toEqual(redFlags);
    expect(result.cautions).not.toContain(NO_DATA_CAUTION);
  });

  test.each<FlexibleStartSalary>(['yes', 'maybe'])(
    'adds the salary caution when flexible_start_salary is %s',
    (flexible) => {
      const result = getCompanySignals(
        company({ flexible_start_salary: flexible, hires_juniors: 'sometimes' }),
        { score: 50, red_flags: [] },
      );

      expect(result.cautions).toEqual([SALARY_CAUTION]);
      expect(result.positives).toEqual([]);
    },
  );

  test.each<FlexibleStartSalary>(['no', 'unknown'])(
    'does not add the salary caution when flexible_start_salary is %s',
    (flexible) => {
      const result = getCompanySignals(
        company({ flexible_start_salary: flexible, hires_juniors: 'sometimes' }),
        { score: 50, red_flags: [] },
      );

      expect(result.cautions).toEqual([]);
    },
  );

  test('adds the internship positive only when internships are offered', () => {
    const offered = getCompanySignals(company({ offers_internships: true }), {
      score: 50,
      red_flags: [],
    });
    expect(offered.positives).toEqual([INTERNSHIP_POSITIVE]);
    expect(offered.cautions).toEqual([]);

    const hiresJuniors = getCompanySignals(
      company({ hires_juniors: 'yes', portfolio_over_experience: true, offers_internships: false }),
      { score: 50, red_flags: [] },
    );
    expect(hiresJuniors.positives).toEqual([]);
  });

  test('recommends apply at 60, including when the company also hires juniors', () => {
    const fromScore = getCompanySignals(company({ hires_juniors: 'rarely' }), {
      score: 60,
      red_flags: [],
    });
    expect(fromScore.recommendation).toBe('apply');
    expect(fromScore.reason).toBe(REASON_SCORE_AT_LEAST_60);

    const juniorsToo = getCompanySignals(company({ hires_juniors: 'yes' }), {
      score: 60,
      red_flags: [],
    });
    expect(juniorsToo.recommendation).toBe('apply');
    expect(juniorsToo.reason).toBe(REASON_SCORE_AT_LEAST_60);
  });

  test('recommends apply at 40 when the company hires juniors', () => {
    const result = getCompanySignals(company({ hires_juniors: 'yes' }), {
      score: 40,
      red_flags: [],
    });

    expect(result.recommendation).toBe('apply');
    expect(result.reason).toBe(REASON_SCORE_AT_LEAST_40_AND_JUNIORS);
    expect(result.positives).toEqual([]);
  });

  test('recommends maybe at 59 without juniors', () => {
    const known = getCompanySignals(company({ hires_juniors: 'sometimes' }), {
      score: 59,
      red_flags: [],
    });
    expect(known.recommendation).toBe('maybe');
    expect(known.reason).toBe(REASON_NEITHER_APPLY_NOR_SKIP);

    const missing = getCompanySignals(null, { score: 59, red_flags: [] });
    expect(missing.recommendation).toBe('maybe');
    expect(missing.reason).toBe(REASON_NEITHER_APPLY_NOR_SKIP);
  });

  test('recommends maybe at 39 even when the company hires juniors', () => {
    const result = getCompanySignals(company({ hires_juniors: 'yes' }), {
      score: 39,
      red_flags: [],
    });

    expect(result.recommendation).toBe('maybe');
    expect(result.reason).toBe(REASON_NEITHER_APPLY_NOR_SKIP);
  });

  test('recommends maybe at 40 when the company does not hire juniors', () => {
    const result = getCompanySignals(company({ hires_juniors: 'rarely' }), {
      score: 40,
      red_flags: [],
    });

    expect(result.recommendation).toBe('maybe');
    expect(result.reason).toBe(REASON_NEITHER_APPLY_NOR_SKIP);
  });

  test('recommends skip at 24 when there are no positive signals', () => {
    const noData = getCompanySignals(null, { score: 24, red_flags: [UNPAID_FLAG] });
    expect(noData.recommendation).toBe('skip');
    expect(noData.reason).toBe(REASON_SCORE_UNDER_25_NO_POSITIVES);
    expect(noData.positives).toEqual([]);

    const salaryOnly = getCompanySignals(
      company({ flexible_start_salary: 'yes', hires_juniors: 'yes' }),
      { score: 24, red_flags: [] },
    );
    expect(salaryOnly.positives).toEqual([]);
    expect(salaryOnly.cautions).toEqual([SALARY_CAUTION]);
    expect(salaryOnly.recommendation).toBe('skip');
    expect(salaryOnly.reason).toBe(REASON_SCORE_UNDER_25_NO_POSITIVES);
  });

  test('recommends maybe at 24 when an internship is a positive signal', () => {
    const result = getCompanySignals(company({ offers_internships: true }), {
      score: 24,
      red_flags: [],
    });

    expect(result.positives).toEqual([INTERNSHIP_POSITIVE]);
    expect(result.recommendation).toBe('maybe');
    expect(result.reason).toBe(REASON_NEITHER_APPLY_NOR_SKIP);
  });

  test('recommends maybe at 25 when there are no positive signals', () => {
    const result = getCompanySignals(company({ hires_juniors: 'sometimes' }), {
      score: 25,
      red_flags: [],
    });

    expect(result.positives).toEqual([]);
    expect(result.recommendation).toBe('maybe');
    expect(result.reason).toBe(REASON_NEITHER_APPLY_NOR_SKIP);
  });

  test('reason is non-empty and matches the winning rule', () => {
    const cases = [
      getCompanySignals(null, { score: 60, red_flags: [] }),
      getCompanySignals(company({ hires_juniors: 'yes' }), { score: 40, red_flags: [] }),
      getCompanySignals(null, { score: 24, red_flags: [] }),
      getCompanySignals(company({ offers_internships: true }), { score: 24, red_flags: [] }),
      getCompanySignals(company({ hires_juniors: 'sometimes' }), { score: 25, red_flags: [] }),
    ];

    expect(cases.map((result) => result.reason)).toEqual([
      REASON_SCORE_AT_LEAST_60,
      REASON_SCORE_AT_LEAST_40_AND_JUNIORS,
      REASON_SCORE_UNDER_25_NO_POSITIVES,
      REASON_NEITHER_APPLY_NOR_SKIP,
      REASON_NEITHER_APPLY_NOR_SKIP,
    ]);

    for (const result of cases) {
      expect(result.reason.length).toBeGreaterThan(0);
    }
  });
});

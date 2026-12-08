import type { Company, CompanyRecommendation, CompanySignals } from '../types';

export type { CompanyRecommendation, CompanySignals };

const NO_DATA_CAUTION = 'Δεν έχεις δεδομένα για την εταιρεία';
const SALARY_CAUTION = 'Ο μισθός εκκίνησης μπορεί να είναι χαμηλότερος.';
const INTERNSHIP_POSITIVE = 'Προσφέρει πρακτική άσκηση.';
const IGNORABLE_SUFFIX = ' (πιθανώς αγνοήσιμο)';

const REASON_SCORE_AT_LEAST_60 = 'Το σκορ είναι τουλάχιστον 60.';
const REASON_SCORE_AT_LEAST_40_AND_JUNIORS =
  'Το σκορ είναι τουλάχιστον 40 και η εταιρεία προσλαμβάνει juniors.';
const REASON_SCORE_UNDER_25_NO_POSITIVES =
  'Το σκορ είναι κάτω από 25 και δεν υπάρχουν θετικά σήματα.';
const REASON_NEITHER_APPLY_NOR_SKIP =
  'Δεν ταιριάζει ούτε ο κανόνας apply ούτε ο κανόνας skip.';

function isAllUnknown(company: Company): boolean {
  return (
    company.hires_juniors === 'unknown' &&
    company.flexible_start_salary === 'unknown' &&
    company.portfolio_over_experience === false &&
    company.offers_internships === false
  );
}

function isExperienceFlag(flag: string): boolean {
  return flag.includes('senior') || flag.includes('5+ years') || flag.includes('χρόνια εμπειρ');
}

function recommend(
  score: number,
  hiresJuniors: boolean,
  positives: string[],
): { recommendation: CompanyRecommendation; reason: string } {
  if (score >= 60) {
    return { recommendation: 'apply', reason: REASON_SCORE_AT_LEAST_60 };
  }
  if (score >= 40 && hiresJuniors) {
    return { recommendation: 'apply', reason: REASON_SCORE_AT_LEAST_40_AND_JUNIORS };
  }
  if (score < 25 && positives.length === 0) {
    return { recommendation: 'skip', reason: REASON_SCORE_UNDER_25_NO_POSITIVES };
  }
  return { recommendation: 'maybe', reason: REASON_NEITHER_APPLY_NOR_SKIP };
}

export function getCompanySignals(
  company: Company | null,
  analysis: { score: number; red_flags: string[] },
): CompanySignals {
  const positives: string[] = [];
  const cautions: string[] = [];
  let adjusted_red_flags: string[];

  if (company == null || isAllUnknown(company)) {
    cautions.push(NO_DATA_CAUTION);
    adjusted_red_flags = [...analysis.red_flags];
  } else {
    const ignorable = company.hires_juniors === 'yes' && company.portfolio_over_experience === true;
    adjusted_red_flags = analysis.red_flags.map((flag) =>
      ignorable && isExperienceFlag(flag) ? `${flag}${IGNORABLE_SUFFIX}` : flag,
    );
    if (company.flexible_start_salary === 'yes' || company.flexible_start_salary === 'maybe') {
      cautions.push(SALARY_CAUTION);
    }
    if (company.offers_internships === true) {
      positives.push(INTERNSHIP_POSITIVE);
    }
  }

  const { recommendation, reason } = recommend(
    analysis.score,
    company?.hires_juniors === 'yes',
    positives,
  );

  return { positives, cautions, adjusted_red_flags, recommendation, reason };
}

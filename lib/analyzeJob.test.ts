import { analyzeJob } from './analyzeJob';
import { KEYWORDS } from './keywords';
import type { Profile } from '../types';

const SENIOR_FLAG = 'Η αγγελία απευθύνεται σε senior, lead ή principal.';
const YEARS_FLAG = 'Ζητούνται 5+ χρόνια εμπειρίας.';
const UNPAID_FLAG = 'Η θέση είναι απλήρωτη ή μόνο με προμήθεια.';
const LONG_LIST_FLAG = 'Η λίστα απαιτήσεων είναι πολύ μεγάλη.';
const EMPTY_SUMMARY = 'Δεν εντοπίστηκαν τεχνολογίες στην αγγελία.';

const REQUIRED = [
  'React',
  'React Native',
  'Expo',
  'TypeScript',
  'JavaScript',
  'Node.js',
  'Supabase',
  'Firebase',
  'SQL',
  'Git',
  'REST',
  'GraphQL',
  'Docker',
  'AWS',
  'Jest',
  'CI/CD',
  'Tailwind',
  'HTML',
  'CSS',
  'Python',
  'Java',
  'Kotlin',
  'Swift',
  'Next.js',
  'Vue',
  'Angular',
  'PHP',
  'Laravel',
  '.NET',
  'C#',
  'Figma',
  'Agile',
  'Scrum',
];

const FIFTEEN = [
  'React',
  'TypeScript',
  'Python',
  'Docker',
  'Kubernetes',
  'PostgreSQL',
  'Redis',
  'Prisma',
  'Firebase',
  'Supabase',
  'GraphQL',
  'Tailwind',
  'Jest',
  'Figma',
  'Agile',
];

function profile(skills: string[] | null): Profile {
  return {
    id: 'profile-1',
    skills,
    experience_summary: null,
    target_roles: null,
  };
}

function inKeywordOrder(names: string[]): string[] {
  const index = new Map(KEYWORDS.map((keyword, position) => [keyword.canonical, position]));
  return [...names].sort((a, b) => index.get(a)! - index.get(b)!);
}

describe('KEYWORDS', () => {
  test('includes every required term and about 100 specific names', () => {
    const names = KEYWORDS.map((keyword) => keyword.canonical);
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeGreaterThanOrEqual(95);
    expect(names.length).toBeLessThanOrEqual(110);

    for (const name of REQUIRED) {
      expect(names).toContain(name);
    }

    expect(names).not.toContain('Go');
    expect(names).not.toContain('C');
  });
});

describe('analyzeJob', () => {
  test('matches node and react-native aliases in any separator form', () => {
    expect(analyzeJob('nodejs', profile(['node.js'])).matched_keywords).toEqual(['Node.js']);
    expect(analyzeJob('node.js', profile(['nodejs'])).matched_keywords).toEqual(['Node.js']);
    expect(analyzeJob('node-js', profile(['node js'])).matched_keywords).toEqual(['Node.js']);
    expect(analyzeJob('node js', profile(['Node.js'])).matched_keywords).toEqual(['Node.js']);
    expect(analyzeJob('react-native', profile(['React Native'])).matched_keywords).toEqual([
      'React Native',
    ]);
    expect(analyzeJob('React Native', profile(['react-native'])).missing_keywords).not.toContain(
      'React',
    );
  });

  test('matches TYPESCRIPT against a lowercase typescript skill', () => {
    const result = analyzeJob('TYPESCRIPT', profile(['  typescript  ']));
    expect(result.matched_keywords).toEqual(['TypeScript']);
    expect(result.missing_keywords).toEqual([]);
    expect(result.score).toBe(100);
    expect(result.summary).toBe('Ταίριασμα 100%: καλύπτεις 1 από 1 τεχνολογίες.');
  });

  test('does not treat JavaScript as Java', () => {
    const result = analyzeJob('JavaScript developer', profile(['java', 'javascript']));
    expect(result.matched_keywords).toEqual(['JavaScript']);
    expect(result.missing_keywords).toEqual([]);
    expect(result.matched_keywords).not.toContain('Java');
  });

  test('does not also yield React when the span is React Native', () => {
    const result = analyzeJob('React Native', profile(['react', 'react native']));
    expect(result.matched_keywords).toEqual(['React Native']);
    expect(result.missing_keywords).toEqual([]);
  });

  test('keeps both React and React Native when they do not overlap', () => {
    const result = analyzeJob('React and React Native', profile(['react', 'react-native']));
    expect(result.matched_keywords).toEqual(['React', 'React Native']);
    expect(result.missing_keywords).toEqual([]);
  });

  test('does not treat GitHub as Git', () => {
    const result = analyzeJob('GitHub', profile(['git', 'github']));
    expect(result.matched_keywords).toEqual(['GitHub']);
    expect(result.missing_keywords).toEqual([]);
  });

  test('does not match bare Go or bare C', () => {
    const result = analyzeJob('We write Go and C services', profile(['golang', 'c#', 'c++']));
    expect(result.matched_keywords).toEqual([]);
    expect(result.missing_keywords).toEqual([]);
    expect(result.score).toBe(0);
  });

  test('empty text scores 0 with empty arrays and the empty summary', () => {
    const result = analyzeJob('', profile(['typescript']));
    expect(result.score).toBe(0);
    expect(result.matched_keywords).toEqual([]);
    expect(result.missing_keywords).toEqual([]);
    expect(result.red_flags).toEqual([]);
    expect(result.summary).toBe(EMPTY_SUMMARY);
  });

  test('puts every found keyword in missing when no skill matches', () => {
    const result = analyzeJob('TypeScript and Python', profile(['java']));
    expect(result.matched_keywords).toEqual([]);
    expect(result.missing_keywords).toEqual(['TypeScript', 'Python']);
    expect(result.score).toBe(0);
    expect(result.summary).toBe('Ταίριασμα 0%: καλύπτεις 0 από 2 τεχνολογίες.');
  });

  test('treats null skills as no matches', () => {
    const result = analyzeJob('TypeScript and Python', profile(null));
    expect(result.matched_keywords).toEqual([]);
    expect(result.missing_keywords).toEqual(['TypeScript', 'Python']);
    expect(result.score).toBe(0);
  });

  test('scores 1 of 2 as 50', () => {
    const result = analyzeJob('TypeScript and Python', profile(['typescript']));
    expect(result.matched_keywords).toEqual(['TypeScript']);
    expect(result.missing_keywords).toEqual(['Python']);
    expect(result.score).toBe(50);
    expect(result.summary).toBe('Ταίριασμα 50%: καλύπτεις 1 από 2 τεχνολογίες.');
  });

  test('scores 2 of 3 as 67 and follows keyword order', () => {
    const result = analyzeJob('Docker, Python, and TypeScript', profile(['python', 'typescript']));
    expect(result.matched_keywords).toEqual(['TypeScript', 'Python']);
    expect(result.missing_keywords).toEqual(['Docker']);
    expect(result.score).toBe(67);
    expect(result.summary).toBe('Ταίριασμα 67%: καλύπτεις 2 από 3 τεχνολογίες.');
  });

  test.each(['senior', 'lead', 'principal'])('%s raises the seniority flag', (word) => {
    const result = analyzeJob(`We need a ${word} engineer`, profile([]));
    expect(result.red_flags).toContain(SENIOR_FLAG);
  });

  test('leadership does not raise the seniority flag', () => {
    const result = analyzeJob('leadership experience', profile([]));
    expect(result.red_flags).not.toContain(SENIOR_FLAG);
  });

  test.each(['5+ years', '10+ years', '5+ χρόνια'])(
    '%s raises the experience flag',
    (phrase) => {
      const result = analyzeJob(`Required: ${phrase}`, profile([]));
      expect(result.red_flags).toContain(YEARS_FLAG);
    },
  );

  test('4+ years does not raise the experience flag', () => {
    const result = analyzeJob('4+ years of experience', profile([]));
    expect(result.red_flags).not.toContain(YEARS_FLAG);
  });

  test.each(['unpaid', 'αμισθί', 'commission only'])('%s raises the unpaid flag', (phrase) => {
    const result = analyzeJob(`Compensation: ${phrase}`, profile([]));
    expect(result.red_flags).toContain(UNPAID_FLAG);
  });

  test('15 keywords do not raise the long-list flag', () => {
    const result = analyzeJob(FIFTEEN.join(' '), profile([]));
    expect(result.missing_keywords).toEqual(inKeywordOrder(FIFTEEN));
    expect(result.red_flags).not.toContain(LONG_LIST_FLAG);
  });

  test('16 keywords raise the long-list flag', () => {
    const names = [...FIFTEEN, 'Scrum'];
    const result = analyzeJob(names.join(' '), profile([]));
    expect(result.missing_keywords).toEqual(inKeywordOrder(names));
    expect(result.red_flags).toContain(LONG_LIST_FLAG);
  });

  test('keeps red flags in seniority, experience, unpaid, long-list order', () => {
    const text = `${[...FIFTEEN, 'Scrum'].join(' ')} senior unpaid 5+ years`;
    const result = analyzeJob(text, profile([]));
    expect(result.red_flags).toEqual([SENIOR_FLAG, YEARS_FLAG, UNPAID_FLAG, LONG_LIST_FLAG]);
  });
});

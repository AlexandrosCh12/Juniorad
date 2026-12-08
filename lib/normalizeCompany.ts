const TRAILING_SUFFIXES = [
  'limited',
  'e p e',
  'ε π ε',
  'epe',
  'επε',
  'a e',
  'α ε',
  'ltd',
  'ae',
  'αε',
];

const MAX_SUFFIX_REMOVALS = 3;

function stripOneTrailingSuffix(value: string): string {
  for (const suffix of TRAILING_SUFFIXES) {
    if (value === suffix) return '';
    const tail = ` ${suffix}`;
    if (value.endsWith(tail)) return value.slice(0, -tail.length);
  }
  return value;
}

export function normalizeCompany(name: string): string {
  let normalized = name
    .toLocaleLowerCase('el')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

  for (let attempt = 0; attempt < MAX_SUFFIX_REMOVALS; attempt += 1) {
    const stripped = stripOneTrailingSuffix(normalized);
    if (stripped === normalized) break;
    normalized = stripped;
  }

  return normalized;
}

import type { Profile } from '../types';
import { KEYWORDS, type Keyword } from './keywords';

export type JobAnalysis = {
  score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  red_flags: string[];
  summary: string;
};

const SENIOR_FLAG = 'Η αγγελία απευθύνεται σε senior, lead ή principal.';
const YEARS_FLAG = 'Ζητούνται 5+ χρόνια εμπειρίας.';
const UNPAID_FLAG = 'Η θέση είναι απλήρωτη ή μόνο με προμήθεια.';
const LONG_LIST_FLAG = 'Η λίστα απαιτήσεων είναι πολύ μεγάλη.';
const EMPTY_SUMMARY = 'Δεν εντοπίστηκαν τεχνολογίες στην αγγελία.';

const SENIOR_PATTERN = /(?<![\p{L}\p{N}])(?:senior|lead|principal)(?![\p{L}\p{N}])/iu;
const YEARS_PATTERN = /(?:[5-9]|[1-9]\d)\s*\+\s*(?:years?|χρόνια)/iu;
const UNPAID_PATTERN = /unpaid/iu;
const AMISTHI_PATTERN = /αμισθί/iu;
const COMMISSION_PATTERN = /commission only/iu;

const SEPARATOR = '[\\s./-]*';

type Span = {
  canonical: string;
  start: number;
  end: number;
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function patternFor(term: string): string {
  const trimmed = term.trim();
  const tokens = trimmed.split(/[\s./-]+/).filter((token) => token.length > 0);
  const body = tokens.map(escapeRegExp).join(SEPARATOR);
  const prefix = trimmed.startsWith('.') ? '\\.' : '';
  return `(?<![\\p{L}\\p{N}])${prefix}${body}(?![\\p{L}\\p{N}])`;
}

const COMPILED = KEYWORDS.map((keyword) => ({
  canonical: keyword.canonical,
  sources: [...new Set([keyword.canonical, ...keyword.aliases].map(patternFor))],
}));

function findSpans(text: string): Span[] {
  const spans: Span[] = [];

  for (const keyword of COMPILED) {
    for (const source of keyword.sources) {
      const regex = new RegExp(source, 'giu');
      for (const match of text.matchAll(regex)) {
        const start = match.index;
        if (start === undefined || match[0].length === 0) continue;
        spans.push({
          canonical: keyword.canonical,
          start,
          end: start + match[0].length,
        });
      }
    }
  }

  return spans;
}

function keepLongestSpans(spans: Span[]): Span[] {
  const sorted = [...spans].sort(
    (a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start,
  );
  const kept: Span[] = [];

  for (const span of sorted) {
    const overlaps = kept.some((other) => span.start < other.end && other.start < span.end);
    if (!overlaps) kept.push(span);
  }

  return kept;
}

function foundCanonicals(spans: Span[]): string[] {
  const found = new Set(spans.map((span) => span.canonical));
  return KEYWORDS.filter((keyword) => found.has(keyword.canonical)).map(
    (keyword) => keyword.canonical,
  );
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function skillSet(skills: string[] | null): Set<string> {
  const names = new Set<string>();
  if (!skills) return names;

  for (const skill of skills) {
    const normalized = normalize(skill);
    if (normalized) names.add(normalized);
  }

  return names;
}

function skillMatches(keyword: Keyword, skills: Set<string>): boolean {
  if (skills.has(normalize(keyword.canonical))) return true;
  return keyword.aliases.some((alias) => skills.has(normalize(alias)));
}

function redFlags(text: string, foundCount: number): string[] {
  const flags: string[] = [];

  if (SENIOR_PATTERN.test(text)) flags.push(SENIOR_FLAG);
  if (YEARS_PATTERN.test(text)) flags.push(YEARS_FLAG);
  if (UNPAID_PATTERN.test(text) || AMISTHI_PATTERN.test(text) || COMMISSION_PATTERN.test(text)) {
    flags.push(UNPAID_FLAG);
  }
  if (foundCount > 15) flags.push(LONG_LIST_FLAG);

  return flags;
}

function summaryFor(score: number, matched: number, found: number): string {
  if (found === 0) return EMPTY_SUMMARY;
  return `Ταίριασμα ${score}%: καλύπτεις ${matched} από ${found} τεχνολογίες.`;
}

export function analyzeJob(jobText: string, profile: Profile): JobAnalysis {
  const found = foundCanonicals(keepLongestSpans(findSpans(jobText)));
  const skills = skillSet(profile.skills);
  const keywordsByName = new Map(KEYWORDS.map((keyword) => [keyword.canonical, keyword]));
  const matched_keywords = found.filter((name) => skillMatches(keywordsByName.get(name)!, skills));
  const missing_keywords = found.filter((name) => !skillMatches(keywordsByName.get(name)!, skills));
  const score = found.length === 0 ? 0 : Math.round((matched_keywords.length / found.length) * 100);

  return {
    score,
    matched_keywords,
    missing_keywords,
    red_flags: redFlags(jobText, found.length),
    summary: summaryFor(score, matched_keywords.length, found.length),
  };
}

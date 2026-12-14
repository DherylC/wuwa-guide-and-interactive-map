import type { ArchiveData } from '../types/game.ts';

export type GlossaryTerm = ArchiveData['terms'][number];

export interface ResolvedGlossaryTerm {
  term: GlossaryTerm;
  matchedByAlias: boolean;
}

const TERM_ALIASES: Record<string, string> = {
  td: 'tacet discord',
  tds: 'tacet discord',
  waveworn: 'waveworn phenomenon',
  'waveworn phenomena': 'waveworn phenomenon',
  echoes: 'echo',
  liondances: 'liondance',
};

function normalizeTermText(raw: string): string {
  return raw
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function stripPunctuation(raw: string): string {
  return raw.replace(/['".,:;!?()[\]{}]/g, '').replace(/\s+/g, ' ').trim();
}

function singularizeCandidates(normalized: string): string[] {
  const candidates: string[] = [];
  if (normalized.endsWith('ies') && normalized.length > 4) {
    candidates.push(`${normalized.slice(0, -3)}y`);
  }
  if (normalized.endsWith('es') && normalized.length > 3) {
    candidates.push(normalized.slice(0, -2));
  }
  if (normalized.endsWith('s') && normalized.length > 2) {
    candidates.push(normalized.slice(0, -1));
  }
  return candidates;
}

/**
 * Resolves an inline `{{term}}` token against the Archive glossary terms.
 */
export function resolveGlossaryTerm(
  rawTerm: string,
  terms: GlossaryTerm[]
): ResolvedGlossaryTerm | null {
  const normalized = normalizeTermText(rawTerm);
  if (!normalized || terms.length === 0) return null;

  // 1. Exact case-insensitive title match
  for (const term of terms) {
    if (normalizeTermText(term.title) === normalized) {
      return { term, matchedByAlias: false };
    }
  }

  // 2. Known alias / abbreviation mapping
  const aliasTarget = TERM_ALIASES[normalized];
  if (aliasTarget) {
    for (const term of terms) {
      if (normalizeTermText(term.title) === aliasTarget) {
        return { term, matchedByAlias: true };
      }
    }
  }

  // 3. Singularization / pluralization fallback
  const singulars = singularizeCandidates(normalized);
  for (const candidate of singulars) {
    for (const term of terms) {
      if (normalizeTermText(term.title) === candidate) {
        return { term, matchedByAlias: true };
      }
    }
  }
  for (const term of terms) {
    const titleNorm = normalizeTermText(term.title);
    if (singularizeCandidates(titleNorm).includes(normalized)) {
      return { term, matchedByAlias: true };
    }
  }

  // 4. Punctuation-stripped normalized match
  const stripped = stripPunctuation(normalized);
  if (stripped) {
    for (const term of terms) {
      if (stripPunctuation(normalizeTermText(term.title)) === stripped) {
        return { term, matchedByAlias: true };
      }
    }
  }

  // 5. Unambiguous prefix / word-boundary match for longer tokens
  if (normalized.length >= 4) {
    for (const term of terms) {
      const titleNorm = normalizeTermText(term.title);
      if (titleNorm.startsWith(`${normalized} `) || titleNorm.startsWith(`${normalized}:`)) {
        return { term, matchedByAlias: true };
      }
    }
  }

  return null;
}

/**
 * Extracts unique `{{term}}` tokens from a game text block in appearance order.
 */
export function extractUniqueTerms(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const regex = /\{\{([^}]+)\}\}/g;
  let match: RegExpExecArray | null = regex.exec(text);
  while (match !== null) {
    const raw = match[1].trim();
    const key = raw.toLowerCase();
    if (raw && !seen.has(key)) {
      seen.add(key);
      out.push(raw);
    }
    match = regex.exec(text);
  }
  return out;
}

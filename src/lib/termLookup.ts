import type { ArchiveData } from '../types/game.ts';

export type GlossaryTerm = ArchiveData['terms'][number];

export interface ResolvedGlossaryTerm {
  term: GlossaryTerm;
  matchedByAlias: boolean;
}

export type GlossaryLookup = ReadonlyMap<string, ResolvedGlossaryTerm>;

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

const lookupCache = new WeakMap<readonly GlossaryTerm[], Map<string, ResolvedGlossaryTerm>>();

function setIfAbsent(
  map: Map<string, ResolvedGlossaryTerm>,
  key: string,
  entry: ResolvedGlossaryTerm
): void {
  if (key && !map.has(key)) {
    map.set(key, entry);
  }
}

function buildLookup(terms: readonly GlossaryTerm[]): Map<string, ResolvedGlossaryTerm> {
  const map = new Map<string, ResolvedGlossaryTerm>();
  const titled: Array<{ titleNorm: string; term: GlossaryTerm }> = [];

  for (const term of terms) {
    const titleNorm = normalizeTermText(term.title);
    if (!titleNorm) continue;
    titled.push({ titleNorm, term });
    setIfAbsent(map, titleNorm, { term, matchedByAlias: false });
  }

  for (const [alias, target] of Object.entries(TERM_ALIASES)) {
    const resolvedTarget = map.get(target);
    if (resolvedTarget) {
      setIfAbsent(map, alias, { term: resolvedTarget.term, matchedByAlias: true });
    }
  }

  for (const { titleNorm, term } of titled) {
    const aliasEntry: ResolvedGlossaryTerm = { term, matchedByAlias: true };
    if (titleNorm.length > 1) {
      setIfAbsent(map, `${titleNorm}s`, aliasEntry);
      setIfAbsent(map, `${titleNorm}es`, aliasEntry);
    }
    if (titleNorm.endsWith('y') && titleNorm.length > 2) {
      setIfAbsent(map, `${titleNorm.slice(0, -1)}ies`, aliasEntry);
    }
  }

  for (const { titleNorm, term } of titled) {
    const singularEntry: ResolvedGlossaryTerm = { term, matchedByAlias: true };
    for (const candidate of singularizeCandidates(titleNorm)) {
      setIfAbsent(map, candidate, singularEntry);
    }
  }

  for (const { titleNorm, term } of titled) {
    const strippedEntry: ResolvedGlossaryTerm = { term, matchedByAlias: true };
    setIfAbsent(map, stripPunctuation(titleNorm), strippedEntry);
  }

  for (const { titleNorm, term } of titled) {
    const prefixEntry: ResolvedGlossaryTerm = { term, matchedByAlias: true };
    for (let i = 4; i < titleNorm.length; i += 1) {
      const ch = titleNorm[i];
      if (ch === ' ' || ch === ':') {
        setIfAbsent(map, titleNorm.slice(0, i), prefixEntry);
      }
    }
  }

  return map;
}

export function getGlossaryLookup(terms: readonly GlossaryTerm[]): GlossaryLookup {
  const cached = lookupCache.get(terms);
  if (cached) return cached;
  const lookup = buildLookup(terms);
  lookupCache.set(terms, lookup);
  return lookup;
}

function lookupNormalized(
  lookup: GlossaryLookup,
  normalized: string
): ResolvedGlossaryTerm | null {
  const direct = lookup.get(normalized);
  if (direct) return direct;
  const strippedKey = stripPunctuation(normalized);
  if (strippedKey && strippedKey !== normalized) {
    const stripped = lookup.get(strippedKey);
    if (stripped) return stripped;
  }
  return null;
}

export function lookupGlossaryTerm(
  rawTerm: string,
  lookup: GlossaryLookup
): ResolvedGlossaryTerm | null {
  const normalized = normalizeTermText(rawTerm);
  if (!normalized || lookup.size === 0) return null;
  return lookupNormalized(lookup, normalized);
}

export function hasGlossaryTermInLookup(rawTerm: string, lookup: GlossaryLookup): boolean {
  return lookupGlossaryTerm(rawTerm, lookup) !== null;
}

/**
 * Resolves an inline `{{term}}` token against the Archive glossary terms.
 */
export function resolveGlossaryTerm(
  rawTerm: string,
  terms: GlossaryTerm[]
): ResolvedGlossaryTerm | null {
  if (terms.length === 0) return null;
  return lookupGlossaryTerm(rawTerm, getGlossaryLookup(terms));
}

export function hasGlossaryTerm(rawTerm: string, terms: GlossaryTerm[]): boolean {
  return resolveGlossaryTerm(rawTerm, terms) !== null;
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

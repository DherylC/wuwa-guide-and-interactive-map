import {
  NIGHTMARE_NEST_CATALOG,
  TACET_FIELD_CATALOG,
  TD_NEST_CATALOG,
  isNightmareEcho,
  isPhantomEcho,
} from '../src/features/tacet/tacetCatalog.ts';
import type { Echo, SonataSet } from '../src/types/game.ts';
import type {
  TacetCatalogData,
  TacetFieldDef,
  TacetNestDef,
} from '../src/types/tacet.ts';

const FANDOM_API = 'https://wutheringwaves.fandom.com/api.php';
const USER_AGENT = 'WooWa-Sync/1.0 (+https://github.com/DherylC)';
const BATCH_SIZE = 40;

const OVERVIEW_TITLES = [
  'Tacet Suppression',
  'Tacet Field',
  'Nightmare Purification',
  'Tacet Discord Nest',
] as const;

const CATEGORY_NAMES = [
  'Tacet Fields',
  'Tacet Suppression',
  'Nightmare Purification',
  'Nightmare Nests',
  'Tacet Discord Nests',
] as const;

type ParsedEntryKind = 'field' | 'nightmare-nest' | 'td-nest';

interface ParsedEntry {
  kind: ParsedEntryKind;
  id: string;
  name: string;
  region: string;
  sonataIds: string[];
  echoSlugs: string[];
}

interface NameMatcher<T extends string> {
  needle: string;
  value: T;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function toKebabId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanWikiTitle(raw: string): string {
  return raw
    .replace(/^Tacet\s+(?:Field|Suppression)\s*[:\-–]\s*/i, '')
    .replace(/^Nightmare\s+(?:Purification|Nest)\s*[:\-–]\s*/i, '')
    .replace(/^Tacet\s+Discord\s+Nest\s*[:\-–]\s*/i, '')
    .replace(/\s*\((?:Tacet Field|Nightmare Nest|TD Nest)\)\s*$/i, '')
    .trim();
}

function stripWikitextMarkup(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/\{\{[^}]*\}\}/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchFandomJson(
  params: Record<string, string>
): Promise<unknown> {
  const url = new URL(FANDOM_API);
  for (const [key, val] of Object.entries(params)) {
    url.searchParams.set(key, val);
  }
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString(), {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(25_000),
  });

  if (!res.ok) {
    throw new Error(`Fandom API HTTP ${res.status}`);
  }
  return (await res.json()) as unknown;
}

async function fetchCategoryTitles(categoryName: string): Promise<string[]> {
  try {
    const data = await fetchFandomJson({
      action: 'query',
      list: 'categorymembers',
      cmtitle: `Category:${categoryName}`,
      cmnamespace: '0',
      cmlimit: '200',
    });
    if (!isRecord(data) || !isRecord(data.query)) return [];
    const members = data.query.categorymembers;
    if (!Array.isArray(members)) return [];

    const titles: string[] = [];
    for (const item of members) {
      if (isRecord(item) && typeof item.title === 'string') {
        titles.push(item.title);
      }
    }
    return titles;
  } catch {
    return [];
  }
}

async function fetchWikitextBatch(
  titles: readonly string[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const unique = Array.from(
    new Set(titles.map((t) => t.trim()).filter((t) => t.length > 0))
  );

  for (let i = 0; i < unique.length; i += BATCH_SIZE) {
    const chunk = unique.slice(i, i + BATCH_SIZE);
    try {
      const data = await fetchFandomJson({
        action: 'query',
        prop: 'revisions',
        rvprop: 'content',
        rvslots: 'main',
        redirects: '1',
        titles: chunk.join('|'),
      });
      if (!isRecord(data) || !isRecord(data.query)) continue;
      const pages = data.query.pages;
      if (!isRecord(pages)) continue;

      const contentByTitle = new Map<string, string>();
      for (const page of Object.values(pages)) {
        if (!isRecord(page) || typeof page.title !== 'string') continue;
        const revisions = page.revisions;
        if (!Array.isArray(revisions) || revisions.length === 0) continue;
        const rev = revisions[0];
        if (!isRecord(rev) || !isRecord(rev.slots)) continue;
        const main = rev.slots.main;
        if (!isRecord(main)) continue;
        const text =
          typeof main['*'] === 'string'
            ? main['*']
            : typeof main.content === 'string'
              ? main.content
              : null;
        if (text) {
          contentByTitle.set(page.title, text);
        }
      }

      const aliasMap = new Map<string, string>();
      for (const key of ['normalized', 'redirects'] as const) {
        const list = data.query[key];
        if (!Array.isArray(list)) continue;
        for (const item of list) {
          if (
            isRecord(item) &&
            typeof item.from === 'string' &&
            typeof item.to === 'string'
          ) {
            aliasMap.set(item.from, item.to);
          }
        }
      }

      for (const requested of chunk) {
        let resolved = requested;
        for (let hop = 0; hop < 5; hop += 1) {
          const next = aliasMap.get(resolved);
          if (!next || next === resolved) break;
          resolved = next;
        }
        const text = contentByTitle.get(resolved);
        if (text) {
          result.set(requested, text);
        }
      }

      for (const [title, text] of contentByTitle.entries()) {
        if (!result.has(title)) {
          result.set(title, text);
        }
      }
    } catch {
      // Skip failed batch and continue with other batches
    }
  }

  return result;
}

function buildMatchers(
  sonataSets: readonly SonataSet[],
  echoes: readonly Echo[]
): {
  sonataMatchers: NameMatcher<string>[];
  regularEchoMatchers: NameMatcher<string>[];
  nightmareEchoMatchers: NameMatcher<string>[];
} {
  const sonataMatchers: NameMatcher<string>[] = sonataSets
    .map((s) => ({ needle: s.name.toLowerCase(), value: s.id }))
    .sort((a, b) => b.needle.length - a.needle.length);

  const regularEchoMatchers: NameMatcher<string>[] = [];
  const nightmareEchoMatchers: NameMatcher<string>[] = [];

  for (const echo of echoes) {
    if (isPhantomEcho(echo)) continue;
    if (echo.cost !== 1 && echo.cost !== 3) continue;
    const matcher = { needle: echo.name.toLowerCase(), value: echo.slug };
    if (isNightmareEcho(echo)) {
      nightmareEchoMatchers.push(matcher);
    } else {
      regularEchoMatchers.push(matcher);
    }
  }

  regularEchoMatchers.sort((a, b) => b.needle.length - a.needle.length);
  nightmareEchoMatchers.sort((a, b) => b.needle.length - a.needle.length);

  return { sonataMatchers, regularEchoMatchers, nightmareEchoMatchers };
}

function matchNeedles(
  text: string,
  matchers: readonly NameMatcher<string>[]
): string[] {
  const lower = text.toLowerCase();
  const out: string[] = [];
  const seen = new Set<string>();
  for (const matcher of matchers) {
    if (seen.has(matcher.value)) continue;
    if (lower.includes(matcher.needle)) {
      seen.add(matcher.value);
      out.push(matcher.value);
    }
  }
  return out;
}

function extractSubpageLinks(wikitext: string): string[] {
  const titles: string[] = [];
  const seen = new Set<string>();
  const linkRe = /\[\[([^|\]]+)(?:\|[^\]]*)?\]\]/g;
  let match: RegExpExecArray | null = linkRe.exec(wikitext);
  while (match !== null) {
    const rawTarget = match[1].split('#')[0].trim();
    if (
      rawTarget.length > 0 &&
      !rawTarget.includes(':') &&
      /tacet|nightmare|purification|nest/i.test(rawTarget) &&
      !seen.has(rawTarget)
    ) {
      seen.add(rawTarget);
      titles.push(rawTarget);
    }
    match = linkRe.exec(wikitext);
  }
  return titles;
}

function extractInfoboxRegion(wikitext: string): string {
  const regionMatch = wikitext.match(
    /\|\s*(?:region|area|location|subarea)\s*=\s*([^\n|{}]+)/i
  );
  if (!regionMatch) return 'Solaris-3';
  const cleaned = stripWikitextMarkup(regionMatch[1]);
  return cleaned.length > 0 ? cleaned : 'Solaris-3';
}

function classifyKind(
  title: string,
  wikitext: string
): ParsedEntryKind | null {
  const combined = `${title}\n${wikitext.slice(0, 600)}`;
  if (/nightmare\s+(?:purification|nest)/i.test(combined)) {
    return 'nightmare-nest';
  }
  if (/tacet\s+discord\s+nest|\btd\s+nest\b/i.test(combined)) {
    return 'td-nest';
  }
  if (/tacet\s+(?:field|suppression)/i.test(combined)) {
    return 'field';
  }
  return null;
}

function parseOverviewTables(
  overviewTitle: string,
  wikitext: string,
  sonataMatchers: readonly NameMatcher<string>[],
  regularEchoMatchers: readonly NameMatcher<string>[],
  nightmareEchoMatchers: readonly NameMatcher<string>[]
): ParsedEntry[] {
  const kind = classifyKind(overviewTitle, overviewTitle);
  if (!kind) return [];

  const entries: ParsedEntry[] = [];
  let currentRegion = 'Solaris-3';
  const lines = wikitext.split(/\r?\n/);
  let currentRowLines: string[] = [];
  let inTable = false;

  const flushRow = () => {
    if (currentRowLines.length === 0) return;
    const rowText = currentRowLines.join(' ');
    currentRowLines = [];

    const sonataIds = matchNeedles(rowText, sonataMatchers);
    if (sonataIds.length === 0) return;

    const firstCellMatch = rowText.match(
      /^\|\s*(?:[^|\n]*\|)?\s*([^|\n!]+)/
    );
    const firstLinkMatch = rowText.match(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/);
    const rawName = stripWikitextMarkup(
      firstLinkMatch?.[1] ?? firstCellMatch?.[1] ?? ''
    );
    const name = cleanWikiTitle(rawName);
    if (!name || name.length < 3) return;

    const echoMatchers =
      kind === 'nightmare-nest' ? nightmareEchoMatchers : regularEchoMatchers;
    const echoSlugs = matchNeedles(rowText, echoMatchers);

    entries.push({
      kind,
      id: toKebabId(name),
      name,
      region: currentRegion,
      sonataIds,
      echoSlugs,
    });
  };

  for (const line of lines) {
    const headingMatch = line.match(/^={2,4}\s*([^=]+?)\s*={2,4}$/);
    if (headingMatch) {
      flushRow();
      inTable = false;
      const heading = stripWikitextMarkup(headingMatch[1]);
      if (
        heading &&
        !/list|overview|rewards|gallery|trivia|navigation|references/i.test(
          heading
        )
      ) {
        currentRegion = heading;
      }
      continue;
    }

    if (line.startsWith('{|')) {
      inTable = true;
      currentRowLines = [];
      continue;
    }
    if (line.startsWith('|}')) {
      flushRow();
      inTable = false;
      continue;
    }
    if (!inTable) continue;

    if (line.startsWith('|-')) {
      flushRow();
      continue;
    }
    if (line.startsWith('!')) continue;
    currentRowLines.push(line);
  }
  flushRow();

  return entries;
}

function mergeCatalogEntries(
  baseCatalog: readonly TacetNestDef[],
  wikiEntries: readonly ParsedEntry[],
  validSonataSet: Set<string>,
  validEchoSlugSet: Set<string>
): TacetNestDef[] {
  const merged: Array<{
    id: string;
    name: string;
    region: string;
    sonataIds: string[];
    echoSlugs?: string[];
  }> = baseCatalog.map((entry) => ({
    ...entry,
    sonataIds: [...entry.sonataIds],
    echoSlugs: entry.echoSlugs ? [...entry.echoSlugs] : undefined,
  }));

  const findMatchIndex = (candidate: ParsedEntry): number => {
    const normCandidate = toKebabId(candidate.name);
    const candidateSig = [...candidate.sonataIds].sort().join('|');

    for (let i = 0; i < merged.length; i += 1) {
      const existing = merged[i];
      if (
        existing.id === candidate.id ||
        toKebabId(existing.name) === normCandidate
      ) {
        return i;
      }
      const existingSig = [...existing.sonataIds].sort().join('|');
      if (
        candidateSig.length > 0 &&
        existingSig === candidateSig &&
        existing.sonataIds.length >= 2
      ) {
        return i;
      }
    }
    return -1;
  };

  for (const wiki of wikiEntries) {
    const validSonatas = wiki.sonataIds.filter((id) => validSonataSet.has(id));
    if (validSonatas.length === 0) continue;

    const validSlugs = wiki.echoSlugs.filter((slug) =>
      validEchoSlugSet.has(slug)
    );
    const matchIdx = findMatchIndex(wiki);

    if (matchIdx >= 0) {
      const existing = merged[matchIdx];
      const nextSonatas = Array.from(
        new Set([...existing.sonataIds, ...validSonatas])
      );
      existing.sonataIds = nextSonatas;
      if (existing.echoSlugs && validSlugs.length > 0) {
        existing.echoSlugs = Array.from(
          new Set([...existing.echoSlugs, ...validSlugs])
        );
      }
      continue;
    }

    merged.push({
      id: wiki.id || toKebabId(wiki.name),
      name: wiki.name,
      region: wiki.region,
      sonataIds: validSonatas,
      ...(validSlugs.length > 0 ? { echoSlugs: validSlugs } : {}),
    });
  }

  return merged;
}

export async function syncTacetCatalog(params: {
  sonataSets: readonly SonataSet[];
  echoes: readonly Echo[];
}): Promise<TacetCatalogData> {
  const { sonataMatchers, regularEchoMatchers, nightmareEchoMatchers } =
    buildMatchers(params.sonataSets, params.echoes);

  const validSonataSet = new Set(params.sonataSets.map((s) => s.id));
  const validRegularSlugSet = new Set(
    regularEchoMatchers.map((m) => m.value)
  );
  const validNightmareSlugSet = new Set(
    nightmareEchoMatchers.map((m) => m.value)
  );

  const wikiFields: ParsedEntry[] = [];
  const wikiNightmareNests: ParsedEntry[] = [];
  const wikiTdNests: ParsedEntry[] = [];

  try {
    const [overviewPages, ...categoryLists] = await Promise.all([
      fetchWikitextBatch(OVERVIEW_TITLES),
      ...CATEGORY_NAMES.map((cat) => fetchCategoryTitles(cat)),
    ]);

    const discoveredTitles = new Set<string>();
    for (const list of categoryLists) {
      for (const title of list) {
        discoveredTitles.add(title);
      }
    }

    for (const [overviewTitle, text] of overviewPages.entries()) {
      for (const entry of parseOverviewTables(
        overviewTitle,
        text,
        sonataMatchers,
        regularEchoMatchers,
        nightmareEchoMatchers
      )) {
        if (entry.kind === 'field') wikiFields.push(entry);
        else if (entry.kind === 'nightmare-nest')
          wikiNightmareNests.push(entry);
        else wikiTdNests.push(entry);
      }

      for (const link of extractSubpageLinks(text)) {
        discoveredTitles.add(link);
      }
    }

    for (const overviewTitle of OVERVIEW_TITLES) {
      discoveredTitles.delete(overviewTitle);
    }

    if (discoveredTitles.size > 0) {
      const subpages = await fetchWikitextBatch(Array.from(discoveredTitles));
      for (const [title, text] of subpages.entries()) {
        const kind = classifyKind(title, text);
        if (!kind) continue;

        const sonataIds = matchNeedles(text, sonataMatchers);
        if (sonataIds.length === 0) continue;

        const cleanName = cleanWikiTitle(title);
        if (!cleanName || cleanName.length < 3) continue;

        const echoMatchers =
          kind === 'nightmare-nest'
            ? nightmareEchoMatchers
            : regularEchoMatchers;
        const echoSlugs = matchNeedles(text, echoMatchers);

        const parsed: ParsedEntry = {
          kind,
          id: toKebabId(cleanName),
          name: cleanName,
          region: extractInfoboxRegion(text),
          sonataIds,
          echoSlugs,
        };

        if (kind === 'field') wikiFields.push(parsed);
        else if (kind === 'nightmare-nest') wikiNightmareNests.push(parsed);
        else wikiTdNests.push(parsed);
      }
    }
  } catch (err) {
    console.warn(
      '[sync-tacet] Fandom Wiki unreachable; using curated fallback catalog:',
      err
    );
  }

  const fields: TacetFieldDef[] = mergeCatalogEntries(
    TACET_FIELD_CATALOG,
    wikiFields,
    validSonataSet,
    validRegularSlugSet
  );
  const nightmareNests: TacetNestDef[] = mergeCatalogEntries(
    NIGHTMARE_NEST_CATALOG,
    wikiNightmareNests,
    validSonataSet,
    validNightmareSlugSet
  );
  const tdNests: TacetNestDef[] = mergeCatalogEntries(
    TD_NEST_CATALOG,
    wikiTdNests,
    validSonataSet,
    validRegularSlugSet
  );

  const discoveredTotal =
    wikiFields.length + wikiNightmareNests.length + wikiTdNests.length;

  console.log(
    `[sync-tacet] Synced ${fields.length} Tacet Fields, ${nightmareNests.length} Nightmare Nests, ${tdNests.length} TD Nests (wiki matches: ${discoveredTotal}).`
  );

  return {
    key: 'current',
    fields,
    nightmareNests,
    tdNests,
    syncedAt: new Date().toISOString(),
    source: discoveredTotal > 0 ? 'fandom-wiki' : 'fallback',
  };
}

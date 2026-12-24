import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  isNightmareEcho,
  isPhantomEcho,
} from '../src/features/tacet/tacetCatalog.ts';
import type { Echo, ExplorationCountry, SonataSet } from '../src/types/game.ts';
import type {
  TacetCatalogData,
  TacetFieldDef,
  TacetNestDef,
} from '../src/types/tacet.ts';

const FANDOM_API = 'https://wutheringwaves.fandom.com/api.php';
const USER_AGENT = 'WooWa-Sync/1.0 (+https://github.com/DherylC)';

const OVERVIEW_TITLES = [
  'Tacet Suppression',
  'Nightmare Purification',
  'Tacet Discord Nest',
] as const;

interface NameMatcher {
  needle: string;
  value: string;
}

interface ParsedWikiTable {
  region: string;
  headers: string[];
  rows: string[][];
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

function stripComments(raw: string): string {
  return raw.replace(/<!--[\s\S]*?-->/g, '');
}

function cleanDisplayText(raw: string): string {
  return stripComments(raw)
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/\{\{[^}]*\}\}/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractPrimaryLink(cell: string): {
  title: string;
  display: string;
} | null {
  const cleaned = stripComments(cell);
  const match = cleaned.match(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/);
  if (match) {
    const title = match[1].split('#')[0].trim();
    const display = (match[2] ?? title)
      .replace(/^Tacet\s+(?:Field|Suppression)\s*[:\-–]\s*/i, '')
      .replace(/\s+Tacet\s+Field$/i, '')
      .replace(/\s+Nightmare\s+Nest$/i, '')
      .replace(/\s+Tacet\s+Discord\s+Nest$/i, '')
      .trim();
    if (display.length > 0) {
      return { title, display };
    }
  }
  const fallback = cleanDisplayText(cleaned);
  if (!fallback) return null;
  return { title: fallback, display: fallback };
}

function isIgnoredHeading(heading: string): boolean {
  return /^(?:list\s+of|overview|rewards?|first\s+clear|repeatable|drop\s+rate|tutorials?|other\s+languages|change\s+history|navigation|descriptions?|tacet\s+discord\s+nests?|nightmare\s+nests?|nightmare\s+bosses?)$/i.test(
    heading.trim()
  );
}

function parseWikiTables(wikitext: string): ParsedWikiTable[] {
  const tables: ParsedWikiTable[] = [];
  const lines = stripComments(wikitext).split(/\r?\n/);

  let currentRegion = 'Solaris-3';
  let inTable = false;
  let headers: string[] = [];
  let rows: string[][] = [];
  let currentCells: string[] = [];

  const flushRow = () => {
    if (currentCells.length === 0) return;
    rows.push(currentCells.map((c) => c.trim()));
    currentCells = [];
  };

  const flushTable = () => {
    flushRow();
    if (headers.length > 0 && rows.length > 0) {
      tables.push({ region: currentRegion, headers, rows });
    }
    headers = [];
    rows = [];
    currentCells = [];
    inTable = false;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Track level-3 headings (=== Region ===) ONLY so ==== Nightmare Nests ==== does not clobber region.
    const h3 = line.match(/^===\s*([^=]+?)\s*===$/);
    if (h3) {
      if (inTable) flushTable();
      const heading = cleanDisplayText(h3[1]);
      if (heading && !isIgnoredHeading(heading)) {
        currentRegion = heading;
      }
      continue;
    }

    if (line.startsWith('{|')) {
      if (inTable) flushTable();
      inTable = true;
      headers = [];
      rows = [];
      currentCells = [];
      continue;
    }

    if (!inTable) continue;

    if (line.startsWith('|}')) {
      flushTable();
      continue;
    }

    if (line.startsWith('|-')) {
      flushRow();
      continue;
    }

    if (line.startsWith('!')) {
      const parts = line
        .slice(1)
        .split('!!')
        .map((part) => {
          const strippedAttr = part.replace(/^[^|]*\|(?![\[{])/, '');
          return cleanDisplayText(strippedAttr).toLowerCase();
        })
        .filter((h) => h.length > 0);
      if (headers.length === 0) {
        headers = parts;
      } else {
        headers.push(...parts);
      }
      continue;
    }

    if (line.startsWith('|')) {
      const parts = line.slice(1).split('||');
      if (currentCells.length === 0) {
        currentCells.push(...parts);
      } else {
        currentCells.push(...parts);
      }
      continue;
    }

    if (currentCells.length > 0) {
      currentCells[currentCells.length - 1] += ` ${line}`;
    }
  }

  if (inTable) flushTable();
  return tables;
}

function buildSonataMatchers(sonataSets: readonly SonataSet[]): NameMatcher[] {
  return sonataSets
    .map((s) => ({ needle: s.name.toLowerCase(), value: s.id }))
    .sort((a, b) => b.needle.length - a.needle.length);
}

function matchSonataIdsInOrder(
  cell: string,
  matchers: readonly NameMatcher[]
): string[] {
  const lower = stripComments(cell).toLowerCase();
  const hits: Array<{ index: number; value: string; length: number }> = [];

  for (const matcher of matchers) {
    let searchFrom = 0;
    let idx = lower.indexOf(matcher.needle, searchFrom);
    while (idx >= 0) {
      const overlaps = hits.some(
        (h) => idx < h.index + h.length && idx + matcher.needle.length > h.index
      );
      if (!overlaps) {
        hits.push({
          index: idx,
          value: matcher.value,
          length: matcher.needle.length,
        });
        break;
      }
      searchFrom = idx + 1;
      idx = lower.indexOf(matcher.needle, searchFrom);
    }
  }

  hits.sort((a, b) => a.index - b.index);
  return Array.from(new Set(hits.map((h) => h.value)));
}

function buildEchoNameLookup(
  echoes: readonly Echo[],
  nightmareOnly: boolean
): Map<string, string> {
  const lookup = new Map<string, string>();
  for (const echo of echoes) {
    if (isPhantomEcho(echo)) continue;
    if (echo.cost !== 1 && echo.cost !== 3) continue;
    if (isNightmareEcho(echo) !== nightmareOnly) continue;

    const exact = echo.name.trim().toLowerCase();
    lookup.set(exact, echo.slug);

    // Handle Wiki short names like "Kronaclaw" -> "Reminiscence: Kronaclaw"
    const withoutPrefix = echo.name
      .replace(/^Reminiscence\s*[:\-–]\s*/i, '')
      .trim()
      .toLowerCase();
    if (withoutPrefix && !lookup.has(withoutPrefix)) {
      lookup.set(withoutPrefix, echo.slug);
    }
  }
  return lookup;
}

function extractCardEchoSlugs(
  cell: string,
  lookup: Map<string, string>
): string[] {
  const cleaned = stripComments(cell);
  const slugs: string[] = [];
  const seen = new Set<string>();

  const addName = (rawName: string) => {
    const normalized = rawName.trim().toLowerCase();
    if (!normalized) return;
    const slug = lookup.get(normalized);
    if (slug && !seen.has(slug)) {
      seen.add(slug);
      slugs.push(slug);
    }
  };

  // Match {{Card|<EchoName>|...}} reading ONLY the first parameter to ignore Wiki link= typos.
  const cardRe = /\{\{\s*Card\s*\|([^|}]+)[^}]*\}\}/gi;
  let cardMatch: RegExpExecArray | null = cardRe.exec(cleaned);
  while (cardMatch !== null) {
    addName(cardMatch[1]);
    cardMatch = cardRe.exec(cleaned);
  }

  // Match {{Card List|A, B, C|...}} if used.
  const listRe = /\{\{\s*Card\s+List\s*\|([^|}]+)[^}]*\}\}/gi;
  let listMatch: RegExpExecArray | null = listRe.exec(cleaned);
  while (listMatch !== null) {
    for (const part of listMatch[1].split(',')) {
      addName(part);
    }
    listMatch = listRe.exec(cleaned);
  }

  return slugs;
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

async function fetchWikitextMap(
  titles: readonly string[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const data = await fetchFandomJson({
    action: 'query',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main',
    redirects: '1',
    titles: titles.join('|'),
  });
  if (!isRecord(data) || !isRecord(data.query)) return result;
  const pages = data.query.pages;
  if (!isRecord(pages)) return result;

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
      result.set(page.title, text);
    }
  }
  return result;
}

function parseTacetSuppressionPage(
  wikitext: string,
  sonataMatchers: readonly NameMatcher[],
  echoes: readonly Echo[]
): TacetFieldDef[] {
  const tables = parseWikiTables(wikitext);
  const fields: TacetFieldDef[] = [];
  const seenIds = new Set<string>();

  for (const table of tables) {
    const fieldCol = table.headers.findIndex((h) => h.includes('tacet field'));
    const sonataCol = table.headers.findIndex((h) => h.includes('sonata'));
    if (fieldCol < 0 || sonataCol < 0) continue;

    for (const row of table.rows) {
      const nameCell = row[fieldCol] ?? '';
      const sonataCell = row[sonataCol] ?? '';
      const link = extractPrimaryLink(nameCell);
      if (!link) continue;

      const matchedSonatas = matchSonataIdsInOrder(sonataCell, sonataMatchers);
      // Every real Tacet Field holds exactly 2 Sonata Sets.
      if (matchedSonatas.length < 2) continue;
      const sonataIds = matchedSonatas.slice(0, 2);
      const sonataSet = new Set(sonataIds);

      const id = toKebabId(link.display);
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      const echoSlugs = echoes
        .filter(
          (echo) =>
            !isPhantomEcho(echo) &&
            !isNightmareEcho(echo) &&
            (echo.cost === 1 || echo.cost === 3) &&
            echo.sonataIds.some((sId) => sonataSet.has(sId))
        )
        .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name))
        .map((echo) => echo.slug);

      fields.push({
        id,
        name: link.display,
        region: table.region,
        sonataIds,
        echoSlugs,
      });
    }
  }

  return fields;
}

function parseNightmarePurificationPage(
  wikitext: string,
  sonataMatchers: readonly NameMatcher[],
  nightmareLookup: Map<string, string>
): TacetNestDef[] {
  const tables = parseWikiTables(wikitext);
  const nests: TacetNestDef[] = [];
  const seenIds = new Set<string>();

  for (const table of tables) {
    const nestCol = table.headers.findIndex((h) => h.includes('nightmare nest'));
    const setsCol = table.headers.findIndex((h) => h.includes('set'));
    const echoCol = table.headers.findIndex((h) => h.includes('echo'));
    if (nestCol < 0 || setsCol < 0 || echoCol < 0) continue;

    for (const row of table.rows) {
      const link = extractPrimaryLink(row[nestCol] ?? '');
      if (!link) continue;

      const sonataIds = matchSonataIdsInOrder(row[setsCol] ?? '', sonataMatchers);
      if (sonataIds.length === 0) continue;

      const echoSlugs = extractCardEchoSlugs(row[echoCol] ?? '', nightmareLookup);
      const id = toKebabId(link.display);
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      nests.push({
        id,
        name: link.display,
        region: table.region,
        sonataIds,
        ...(echoSlugs.length > 0 ? { echoSlugs } : {}),
      });
    }
  }

  return nests;
}

function deriveRegionFromFields(
  sonataIds: readonly string[],
  fields: readonly TacetFieldDef[]
): string {
  const counts = new Map<string, number>();
  const setLookup = new Set(sonataIds);

  for (const field of fields) {
    let overlap = 0;
    for (const sId of field.sonataIds) {
      if (setLookup.has(sId)) overlap += 1;
    }
    if (overlap > 0) {
      counts.set(field.region, (counts.get(field.region) ?? 0) + overlap);
    }
  }

  let bestRegion = 'Solaris-3';
  let bestScore = 0;
  for (const [region, score] of counts.entries()) {
    if (score > bestScore) {
      bestScore = score;
      bestRegion = region;
    }
  }
  return bestRegion;
}

function parseTdNestPage(
  wikitext: string,
  sonataMatchers: readonly NameMatcher[],
  regularLookup: Map<string, string>,
  parsedFields: readonly TacetFieldDef[]
): TacetNestDef[] {
  const tables = parseWikiTables(wikitext);
  const nests: TacetNestDef[] = [];
  const seenIds = new Set<string>();

  for (const table of tables) {
    const nestCol = table.headers.findIndex((h) =>
      h.includes('tacet discord nest')
    );
    const setsCol = table.headers.findIndex((h) => h.includes('set'));
    const echoCol = table.headers.findIndex((h) => h.includes('echo'));
    if (nestCol < 0 || setsCol < 0 || echoCol < 0) continue;

    for (const row of table.rows) {
      const link = extractPrimaryLink(row[nestCol] ?? '');
      if (!link) continue;

      const sonataIds = matchSonataIdsInOrder(row[setsCol] ?? '', sonataMatchers);
      if (sonataIds.length === 0) continue;

      const echoSlugs = extractCardEchoSlugs(row[echoCol] ?? '', regularLookup);
      const id = toKebabId(link.display);
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      const region = deriveRegionFromFields(sonataIds, parsedFields);
      nests.push({
        id,
        name: link.display,
        region,
        sonataIds,
        ...(echoSlugs.length > 0 ? { echoSlugs } : {}),
      });
    }
  }

  return nests;
}

async function readExistingFallback(outDir: string): Promise<TacetCatalogData | null> {
  try {
    const raw: unknown = JSON.parse(
      await readFile(resolve(outDir, 'tacet-fields.json'), 'utf8')
    );
    if (
      isRecord(raw) &&
      Array.isArray(raw.fields) &&
      Array.isArray(raw.nightmareNests) &&
      Array.isArray(raw.tdNests)
    ) {
      return {
        key: 'current',
        fields: raw.fields as TacetFieldDef[],
        nightmareNests: raw.nightmareNests as TacetNestDef[],
        tdNests: raw.tdNests as TacetNestDef[],
        syncedAt: new Date().toISOString(),
        source: 'fallback',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function detectNewRegionName(
  parsedFields: readonly TacetFieldDef[],
  explorationCountries?: readonly ExplorationCountry[]
): string {
  if (!explorationCountries || explorationCountries.length === 0) {
    return 'New Region';
  }

  const fieldTexts = parsedFields.map((f) => `${f.region} ${f.name}`.toLowerCase());
  const uncovered = explorationCountries.filter((country) => {
    const title = country.title.trim().toLowerCase();
    if (!title || title === 'region' || title === 'solaris-3') return false;
    const countryCovered = fieldTexts.some((txt) => txt.includes(title));
    if (countryCovered) return false;
    const anyAreaCovered = country.areas.some((area) => {
      const areaTitle = area.title.trim().toLowerCase();
      return areaTitle.length >= 4 && fieldTexts.some((txt) => txt.includes(areaTitle));
    });
    return !anyAreaCovered;
  });

  if (uncovered.length === 0) return 'New Region';

  const nonHub = uncovered.filter((c) => c.id !== '900');
  const pool = nonHub.length > 0 ? nonHub : uncovered;
  const sorted = [...pool].sort((a, b) => Number(b.id) - Number(a.id));
  return sorted[0]?.title.trim() || 'New Region';
}

function appendUncoveredReleaseFields(
  fields: TacetFieldDef[],
  sonataSets: readonly SonataSet[],
  echoes: readonly Echo[],
  fallbackRegion: string
): TacetFieldDef[] {
  const coveredSonataIds = new Set(fields.flatMap((f) => f.sonataIds));
  const seenFieldIds = new Set(fields.map((f) => f.id));

  const uncoveredSets = sonataSets
    .filter((set) => {
      if (set.isBeta || set.threePieceEffect || coveredSonataIds.has(set.id)) {
        return false;
      }
      return echoes.some(
        (echo) =>
          !isPhantomEcho(echo) &&
          !isNightmareEcho(echo) &&
          (echo.cost === 1 || echo.cost === 3) &&
          echo.sonataIds.includes(set.id)
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  if (uncoveredSets.length === 0) return fields;

  const combined = [...fields];
  for (let i = 0; i < uncoveredSets.length; i += 2) {
    const pair = uncoveredSets.slice(i, i + 2);
    const sonataIds = pair.map((s) => s.id);
    const sonataSet = new Set(sonataIds);
    const name = pair.map((s) => s.name).join(' & ');
    const id = toKebabId(name);
    if (!id || seenFieldIds.has(id)) continue;
    seenFieldIds.add(id);

    const echoSlugs = echoes
      .filter(
        (echo) =>
          !isPhantomEcho(echo) &&
          !isNightmareEcho(echo) &&
          (echo.cost === 1 || echo.cost === 3) &&
          echo.sonataIds.some((sId) => sonataSet.has(sId))
      )
      .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name))
      .map((echo) => echo.slug);

    combined.push({
      id,
      name,
      region: fallbackRegion,
      sonataIds,
      echoSlugs,
    });
  }

  return combined;
}

function appendUncoveredReleaseTdNests(
  parsedNests: TacetNestDef[],
  parsedFields: readonly TacetFieldDef[],
  sonataSets: readonly SonataSet[],
  echoes: readonly Echo[],
  fallbackRegion: string
): TacetNestDef[] {
  const coveredFieldSonataIds = new Set(parsedFields.flatMap((f) => f.sonataIds));
  const coveredNestSonataIds = new Set(parsedNests.flatMap((n) => n.sonataIds));
  const seenIds = new Set(parsedNests.map((n) => n.id));

  const uncoveredSets = sonataSets
    .filter((set) => {
      if (
        set.isBeta ||
        set.threePieceEffect ||
        coveredFieldSonataIds.has(set.id) ||
        coveredNestSonataIds.has(set.id)
      ) {
        return false;
      }
      return echoes.some(
        (echo) =>
          !isPhantomEcho(echo) &&
          !isNightmareEcho(echo) &&
          (echo.cost === 1 || echo.cost === 3) &&
          echo.sonataIds.includes(set.id)
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  if (uncoveredSets.length === 0) return parsedNests;

  const id = toKebabId(`${fallbackRegion}-td-nest`);
  if (!id || seenIds.has(id)) return parsedNests;

  const sonataIds = uncoveredSets.map((s) => s.id);
  const sonataSet = new Set(sonataIds);
  const echoSlugs = echoes
    .filter(
      (echo) =>
        !isPhantomEcho(echo) &&
        !isNightmareEcho(echo) &&
        (echo.cost === 1 || echo.cost === 3) &&
        echo.sonataIds.some((sId) => sonataSet.has(sId))
    )
    .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name))
    .map((echo) => echo.slug);

  return [
    ...parsedNests,
    {
      id,
      name: fallbackRegion,
      region: fallbackRegion,
      sonataIds,
      ...(echoSlugs.length > 0 ? { echoSlugs } : {}),
    },
  ];
}

export async function syncTacetCatalog(params: {
  sonataSets: readonly SonataSet[];
  echoes: readonly Echo[];
  explorationCountries?: readonly ExplorationCountry[];
  outDir: string;
}): Promise<TacetCatalogData> {
  const sonataMatchers = buildSonataMatchers(params.sonataSets);
  const regularLookup = buildEchoNameLookup(params.echoes, false);
  const nightmareLookup = buildEchoNameLookup(params.echoes, true);

  try {
    const pages = await fetchWikitextMap(OVERVIEW_TITLES);
    const tacetText = pages.get('Tacet Suppression') ?? '';
    const nightmareText = pages.get('Nightmare Purification') ?? '';
    const tdNestText = pages.get('Tacet Discord Nest') ?? '';

    const parsedFields = tacetText
      ? parseTacetSuppressionPage(tacetText, sonataMatchers, params.echoes)
      : [];
    const fallbackRegion = detectNewRegionName(parsedFields, params.explorationCountries);
    const fields = appendUncoveredReleaseFields(
      parsedFields,
      params.sonataSets,
      params.echoes,
      fallbackRegion
    );
    const nightmareNests = nightmareText
      ? parseNightmarePurificationPage(
          nightmareText,
          sonataMatchers,
          nightmareLookup
        )
      : [];
    const parsedTdNests = tdNestText
      ? parseTdNestPage(tdNestText, sonataMatchers, regularLookup, parsedFields)
      : [];
    const tdNests = appendUncoveredReleaseTdNests(
      parsedTdNests,
      parsedFields,
      params.sonataSets,
      params.echoes,
      fallbackRegion
    );

    if (parsedFields.length > 0) {
      const addedFields = fields.length - parsedFields.length;
      const addedNests = tdNests.length - parsedTdNests.length;
      const fieldSuffix =
        addedFields > 0
          ? ` (+${addedFields} day-1 field${addedFields === 1 ? '' : 's'} in ${fallbackRegion})`
          : '';
      const nestSuffix =
        addedNests > 0
          ? ` (+${addedNests} day-1 nest${addedNests === 1 ? '' : 's'} in ${fallbackRegion})`
          : '';
      console.log(
        `[sync-tacet] Synced 1:1 from Fandom Wiki: ${parsedFields.length} Tacet Fields${fieldSuffix}, ${nightmareNests.length} Nightmare Nests, ${parsedTdNests.length} TD Nests${nestSuffix}.`
      );
      return {
        key: 'current',
        fields,
        nightmareNests,
        tdNests,
        syncedAt: new Date().toISOString(),
        source: 'fandom-wiki',
      };
    }
  } catch (err) {
    console.warn(
      '[sync-tacet] Fandom Wiki unreachable; preserving existing tacet-fields.json:',
      err
    );
  }

  const existing = await readExistingFallback(params.outDir);
  if (existing) {
    console.log(
      `[sync-tacet] Preserved existing fallback catalog: ${existing.fields.length} Tacet Fields, ${existing.nightmareNests.length} Nightmare Nests, ${existing.tdNests.length} TD Nests.`
    );
    return existing;
  }

  return {
    key: 'current',
    fields: [],
    nightmareNests: [],
    tdNests: [],
    syncedAt: new Date().toISOString(),
    source: 'fallback',
  };
}

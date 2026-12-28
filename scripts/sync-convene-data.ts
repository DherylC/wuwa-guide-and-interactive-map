import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { DataManifest, Resonator, Weapon } from '../src/types/game.ts';
import type {
  ConveneBannerCategory,
  ConveneBannerRecord,
  ConvenePoolType,
} from '../src/types/convene.ts';

const OUT_DIR = resolve(process.cwd(), 'public/data/v1');
const FANDOM_API = 'https://wutheringwaves.fandom.com/api.php';
const USER_AGENT = 'WooWa-Sync/1.0 (+https://github.com/DherylC)';
const SPLASH_BASE =
  'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconWeapon732';

const STANDARD_5_RESONATORS = ['1503', '1203', '1301', '1405', '1104'];
const STANDARD_5_WEAPONS = ['21010015', '21020015', '21030015', '21040015', '21050015'];

const LAUNCH_4_RESONATORS = [
  '1402',
  '1202',
  '1102',
  '1601',
  '1103',
  '1602',
  '1403',
  '1204',
  '1303',
];

const LAUNCH_4_WEAPONS = [
  '21010074',
  '21020074',
  '21030074',
  '21040074',
  '21050074',
  '21010024',
  '21020024',
  '21030024',
  '21040024',
  '21050024',
  '21010034',
  '21020034',
  '21030034',
  '21040034',
  '21050034',
  '21010044',
  '21020044',
  '21030044',
  '21040044',
  '21050044',
  '21010064',
  '21020064',
  '21030064',
  '21040064',
  '21050064',
  '21010084',
  '21020084',
  '21030084',
  '21040084',
  '21050084',
  '21010094',
  '21020094',
  '21030094',
  '21040094',
  '21050094',
  '21010104',
  '21020104',
  '21030104',
  '21040104',
  '21050104',
];

const LAUNCH_3_WEAPONS = [
  '21010013',
  '21020013',
  '21030013',
  '21040013',
  '21050013',
  '21010023',
  '21020023',
  '21030023',
  '21040023',
  '21050023',
  '21010043',
  '21020043',
  '21030043',
  '21040043',
  '21050043',
];

const ROW_LABELS = [
  'Anniversary Resonator Convene',
  'Anniversary Weapon Convene',
  'Featured Resonator Convene',
  'Featured Weapon Convene',
];

const MONTHS: Record<string, string> = {
  january: '01',
  february: '02',
  march: '03',
  april: '04',
  may: '05',
  june: '06',
  july: '07',
  august: '08',
  september: '09',
  october: '10',
  november: '11',
  december: '12',
};

interface RawBannerLink {
  pageTitle: string;
  displayTitle: string;
  imageUrl: string;
}

interface BannerRowEntry {
  pageTitle: string;
  displayTitle: string;
  imageUrl: string;
  category: ConveneBannerCategory;
  poolType: ConvenePoolType;
  kind: 'resonator' | 'weapon';
  version: string;
  headerStartDate: string;
  headerEndDate: string;
}

interface ConveneTemplate {
  name: string;
  type: string;
  version: string;
  timeStart: string;
  timeEnd: string;
}

interface PoolTemplate {
  resonator5F: string[];
  weapon5F: string[];
  resonator4F: string[];
  weapon4F: string[];
  resonator5: string[];
  resonator4: string[];
  weapon4: string[];
  weapon3: string[];
}

interface SummaryData {
  resonators: string[];
  weapons: string[];
}

interface EnrichedEntry {
  row: BannerRowEntry;
  content: string;
  convene: ConveneTemplate | null;
  pool: PoolTemplate | null;
  summary: SummaryData | null;
  startDate: string;
  endDate: string;
  version: string;
}

interface FeaturedResolution {
  five: string[];
  four: string[];
  off: string[];
  three: string[];
}

interface BannerUnit {
  category: ConveneBannerCategory;
  poolType: ConvenePoolType;
  kind: 'resonator' | 'weapon';
  version: string;
  startDate: string;
  endDate: string;
  entries: EnrichedEntry[];
  isMultiChoice: boolean;
}

interface BuildContext {
  resonatorNameMap: Map<string, string>;
  weaponNameMap: Map<string, string>;
  resonatorRarity: Map<string, number>;
  weaponRarity: Map<string, number>;
  resonatorIds: Set<string>;
  weaponIds: Set<string>;
  betaResonatorIds: Set<string>;
  betaWeaponIds: Set<string>;
  unmatched: Set<string>;
}

interface LimitedResult {
  records: ConveneBannerRecord[];
  lastOffRes: string[];
  lastOffWeapon: string[];
  lastThree: string[];
}

interface PrydwenBannerCard {
  category: 'character' | 'weapon';
  name: string;
  imageUrl: string;
  version: string;
  phaseHint: number;
  startDate: string;
  endDate: string;
  featuredFiveNames: string[];
  featuredFourNames: string[];
}

interface MediaWikiPage {
  title?: string;
  missing?: string;
  revisions?: Array<{ slots?: { main?: { '*'?: string } } }>;
}

interface MediaWikiResponse {
  query?: {
    pages?: Record<string, MediaWikiPage>;
    redirects?: Array<{ from: string; to: string }>;
    normalized?: Array<{ from: string; to: string }>;
  };
}

interface ParseResponse {
  parse?: { text?: { '*'?: string } };
}

async function readJson<T>(name: string): Promise<T> {
  const raw = await readFile(resolve(OUT_DIR, name), 'utf8');
  // JSON.parse returns any; the on-disk bundle shape is trusted here.
  return JSON.parse(raw) as T;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function decodeUriSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function safeFromCodePoint(cp: number): string {
  if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
    return '';
  }
  return String.fromCodePoint(cp);
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_match, code: string) =>
      safeFromCodePoint(Number(code))
    )
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) =>
      safeFromCodePoint(parseInt(code, 16))
    );
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function getAttr(attrs: string, name: string): string {
  const doubleQuoted = new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i');
  const doubleMatch = doubleQuoted.exec(attrs);
  if (doubleMatch) return doubleMatch[1];
  const singleQuoted = new RegExp(`${name}\\s*=\\s*'([^']*)'`, 'i');
  const singleMatch = singleQuoted.exec(attrs);
  return singleMatch ? singleMatch[1] : '';
}

function normalizeImageUrl(raw: string): string {
  let url = decodeEntities(raw.trim());
  if (!url) return '';
  if (url.startsWith('//')) {
    url = `https:${url}`;
  } else if (url.startsWith('/')) {
    url = `https://wutheringwaves.fandom.com${url}`;
  }
  url = url.replace(
    /\/revision\/latest\/scale-to-width-down\/\d+/,
    '/revision/latest/scale-to-width-down/1000'
  );
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return '';
    parsed.searchParams.set('format', 'webp');
    return parsed.toString();
  } catch {
    return '';
  }
}

function extractImageUrl(html: string): string {
  const imgMatch = /<img\b[^>]*>/i.exec(html);
  if (!imgMatch) return '';
  const tag = imgMatch[0];
  const dataSrc = getAttr(tag, 'data-src');
  const src = getAttr(tag, 'src');
  return normalizeImageUrl(dataSrc || src);
}

function mergeLinks(links: RawBannerLink[]): RawBannerLink[] {
  const map = new Map<string, RawBannerLink>();
  for (const link of links) {
    const key = link.pageTitle.toLowerCase();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...link });
    } else {
      if (!existing.imageUrl && link.imageUrl) existing.imageUrl = link.imageUrl;
      if (!existing.displayTitle && link.displayTitle) existing.displayTitle = link.displayTitle;
    }
  }
  return [...map.values()];
}

function extractBannerLinks(rowHtml: string): RawBannerLink[] {
  const segments = rowHtml.split(
    /class\s*=\s*["'][^"']*\bConvene-banners\b[^"']*["']/i
  );
  const links: RawBannerLink[] = [];
  for (let i = 1; i < segments.length; i++) {
    const cellEnd = segments[i].search(/<\/td>/i);
    const segment = cellEnd >= 0 ? segments[i].slice(0, cellEnd) : segments[i];
    const anchors: Array<RawBannerLink & { isFile: boolean }> = [];
    const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
    let anchorMatch;
    while ((anchorMatch = anchorRe.exec(segment))) {
      const attrs = anchorMatch[1];
      const inner = anchorMatch[2];
      const titleAttr = getAttr(attrs, 'title');
      const href = getAttr(attrs, 'href');
      let pageTitle = decodeEntities(titleAttr).trim();
      if (!pageTitle && href) {
        const wikiMatch = /\/wiki\/([^"?#]+)/.exec(href);
        if (wikiMatch) {
          pageTitle = decodeEntities(
            decodeUriSafe(wikiMatch[1].replace(/_/g, ' '))
          ).trim();
        }
      }
      if (!pageTitle) continue;
      const imageUrl = inner.includes('<img') ? extractImageUrl(inner) : '';
      const displayTitle = stripTags(inner);
      const isFile = /^(File|Special|Category):/i.test(pageTitle);
      anchors.push({ pageTitle, displayTitle, imageUrl, isFile });
    }

    const pageAnchors = anchors.filter((anchor) => !anchor.isFile);
    const fileImages = anchors.filter((anchor) => anchor.isFile && anchor.imageUrl);
    for (const anchor of pageAnchors) {
      let imageUrl = anchor.imageUrl;
      if (!imageUrl && fileImages.length > 0) {
        const fileImage = fileImages.shift();
        if (fileImage) imageUrl = fileImage.imageUrl;
      }
      links.push({
        pageTitle: anchor.pageTitle,
        displayTitle: anchor.displayTitle,
        imageUrl,
      });
    }
  }
  return mergeLinks(links);
}

function labelMapping(label: string): {
  category: ConveneBannerCategory;
  poolType: ConvenePoolType;
  kind: 'resonator' | 'weapon';
} {
  if (label === 'Anniversary Resonator Convene') {
    return { category: 'anniversary-resonator', poolType: 'featured-resonator', kind: 'resonator' };
  }
  if (label === 'Anniversary Weapon Convene') {
    return { category: 'anniversary-weapon', poolType: 'featured-weapon', kind: 'weapon' };
  }
  if (label === 'Featured Weapon Convene') {
    return { category: 'featured-weapon', poolType: 'featured-weapon', kind: 'weapon' };
  }
  return { category: 'featured-resonator', poolType: 'featured-resonator', kind: 'resonator' };
}

function parseVersionHeader(text: string): {
  version: string;
  startDate: string;
  endDate: string;
} | null {
  if (!/version/i.test(text)) return null;
  const versionMatch = /Version\s+([\d.]+)/i.exec(text);
  const version = versionMatch ? versionMatch[1] : '';
  const dateMatch =
    /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})\s*(?:—|–|-|to)\s*([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/.exec(
      text
    );
  let startDate = '';
  let endDate = '';
  if (dateMatch) {
    const startMonth = MONTHS[dateMatch[1].toLowerCase()];
    const endMonth = MONTHS[dateMatch[4].toLowerCase()];
    if (startMonth) {
      startDate = `${dateMatch[3]}-${startMonth}-${dateMatch[2].padStart(2, '0')}`;
    }
    if (endMonth) {
      endDate = `${dateMatch[6]}-${endMonth}-${dateMatch[5].padStart(2, '0')}`;
    }
  }
  if (!version && !startDate) return null;
  return { version, startDate, endDate };
}

function normalizeDate(value: string): string {
  if (!value) return '';
  const isoMatch = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(value);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  const namedMatch = /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/.exec(value);
  if (namedMatch) {
    const month = MONTHS[namedMatch[1].toLowerCase()];
    if (month) return `${namedMatch[3]}-${month}-${namedMatch[2].padStart(2, '0')}`;
  }
  return '';
}

function dateFromTitle(title: string): string {
  const match = /\/(\d{4}-\d{2}-\d{2})$/.exec(title);
  return match ? match[1] : '';
}

function parseConveneListHtml(html: string): BannerRowEntry[] {
  const rows: BannerRowEntry[] = [];
  const rowRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let currentVersion = '';
  let currentStart = '';
  let currentEnd = '';
  let rowMatch;
  while ((rowMatch = rowRe.exec(html))) {
    const rowHtml = rowMatch[1];
    const headerMatch = /<th\b[^>]*colspan\s*=\s*["']?2["']?[^>]*>([\s\S]*?)<\/th>/i.exec(
      rowHtml
    );
    if (headerMatch) {
      const header = parseVersionHeader(stripTags(headerMatch[1]));
      if (header) {
        currentVersion = header.version;
        currentStart = header.startDate;
        currentEnd = header.endDate;
      }
      continue;
    }

    const rowText = stripTags(rowHtml);
    const label = ROW_LABELS.find((candidate) => rowText.includes(candidate));
    if (!label) continue;
    const mapping = labelMapping(label);
    const links = extractBannerLinks(rowHtml);
    for (const link of links) {
      rows.push({
        pageTitle: link.pageTitle,
        displayTitle: link.displayTitle || link.pageTitle,
        imageUrl: link.imageUrl,
        category: mapping.category,
        poolType: mapping.poolType,
        kind: mapping.kind,
        version: currentVersion,
        headerStartDate: currentStart,
        headerEndDate: currentEnd,
      });
    }
  }
  return rows;
}

function findStandardImage(html: string, title: string): string {
  const escaped = escapeRegExp(title);
  const anchorRe = new RegExp(
    `<a\\b[^>]*title\\s*=\\s*["']${escaped}["'][^>]*>([\\s\\S]*?)<\\/a>`,
    'gi'
  );
  let match;
  while ((match = anchorRe.exec(html))) {
    if (match[1].includes('<img')) {
      const url = extractImageUrl(match[1]);
      if (url) return url;
    }
  }
  const idx = html.search(new RegExp(`title\\s*=\\s*["']${escaped}["']`, 'i'));
  if (idx >= 0) {
    const window = html.slice(Math.max(0, idx - 800), idx + 2000);
    return extractImageUrl(window);
  }
  return '';
}

function extractTemplate(content: string, name: string): string | null {
  const re = new RegExp(`\\{\\{${escapeRegExp(name)}(?=\\s*[|}])`, 'i');
  const match = re.exec(content);
  if (!match) return null;
  let depth = 0;
  for (let i = match.index; i < content.length - 1; i++) {
    const pair = content.slice(i, i + 2);
    if (pair === '{{') {
      depth++;
      i++;
    } else if (pair === '}}') {
      depth--;
      i++;
      if (depth === 0) return content.slice(match.index, i + 1);
    }
  }
  return null;
}

function splitTemplateParams(template: string): Map<string, string> {
  let inner = template.trim();
  if (inner.startsWith('{{')) inner = inner.slice(2);
  if (inner.endsWith('}}')) inner = inner.slice(0, -2);

  const parts: string[] = [];
  let braceDepth = 0;
  let bracketDepth = 0;
  let buffer = '';
  for (let i = 0; i < inner.length; i++) {
    const pair = inner.slice(i, i + 2);
    if (pair === '{{') {
      braceDepth++;
      buffer += pair;
      i++;
      continue;
    }
    if (pair === '}}') {
      braceDepth--;
      buffer += pair;
      i++;
      continue;
    }
    if (pair === '[[') {
      bracketDepth++;
      buffer += pair;
      i++;
      continue;
    }
    if (pair === ']]') {
      bracketDepth--;
      buffer += pair;
      i++;
      continue;
    }
    if (inner[i] === '|' && braceDepth === 0 && bracketDepth === 0) {
      parts.push(buffer);
      buffer = '';
      continue;
    }
    buffer += inner[i];
  }
  parts.push(buffer);

  const params = new Map<string, string>();
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    const equals = part.indexOf('=');
    if (equals < 0) continue;
    params.set(part.slice(0, equals).trim().toLowerCase(), part.slice(equals + 1).trim());
  }
  return params;
}

function cleanValue(value: string | undefined): string {
  if (!value) return '';
  const withoutLinks = value.replace(
    /\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,
    (_match, display: string) => display
  );
  const withoutTemplates = withoutLinks.replace(/\{\{[^{}]*\}\}/g, '');
  return decodeEntities(withoutTemplates.replace(/<[^>]+>/g, '')).trim();
}

function parseList(value: string | undefined): string[] {
  if (!value) return [];
  return dedupe(value.split(/[;；]/).map((part) => cleanValue(part)).filter(Boolean));
}

function parseConvene(content: string): ConveneTemplate | null {
  const template = extractTemplate(content, 'Convene');
  if (!template) return null;
  const params = splitTemplateParams(template);
  return {
    name: cleanValue(params.get('name')),
    type: cleanValue(params.get('type')),
    version: cleanValue(params.get('version')),
    timeStart: normalizeDate(cleanValue(params.get('time_start'))),
    timeEnd: normalizeDate(cleanValue(params.get('time_end'))),
  };
}

function parsePool(content: string): PoolTemplate | null {
  const template = extractTemplate(content, 'Convene/Pool');
  if (!template) return null;
  const params = splitTemplateParams(template);
  return {
    resonator5F: parseList(params.get('resonator_5_f')),
    weapon5F: parseList(params.get('weapon_5_f')),
    resonator4F: parseList(params.get('resonator_4_f')),
    weapon4F: parseList(params.get('weapon_4_f')),
    resonator5: parseList(params.get('resonator_5')),
    resonator4: parseList(params.get('resonator_4')),
    weapon4: parseList(params.get('weapon_4')),
    weapon3: parseList(params.get('weapon_3')),
  };
}

function parseSummary(content: string): SummaryData {
  const headingMatch = /===\s*Summary\s*===/i.exec(content);
  if (!headingMatch) return { resonators: [], weapons: [] };
  const after = content.slice(headingMatch.index + headingMatch[0].length);
  const endMatch = /\n==/.exec(after);
  const section = endMatch ? after.slice(0, endMatch.index) : after;

  const weapons: string[] = [];
  const weaponRe = /\{\{\s*Intro\/Weapon\/Full\s*\|\s*([^|}]+)/gi;
  let weaponMatch;
  while ((weaponMatch = weaponRe.exec(section))) {
    const name = cleanValue(weaponMatch[1]);
    if (name) weapons.push(name);
  }

  const withoutWeapons = section.replace(
    /\{\{\s*Intro\/Weapon\/Full[\s\S]*?\}\}/gi,
    ''
  );
  const resonators: string[] = [];
  const linkRe = /\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g;
  let linkMatch;
  while ((linkMatch = linkRe.exec(withoutWeapons))) {
    const raw = cleanValue(linkMatch[1]);
    if (!raw) continue;
    if (/^(File|Special|Category):/i.test(raw)) continue;
    if (/\.(png|jpe?g|webp|gif)$/i.test(raw)) continue;
    resonators.push(raw);
  }

  return { resonators: dedupe(resonators), weapons: dedupe(weapons) };
}

function normalizeNameKey(value: string): string {
  return decodeEntities(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function buildNameMap(items: Array<{ id: string; name: string }>): Map<string, string> {
  const map = new Map<string, string>();
  for (const item of items) {
    const key = normalizeNameKey(item.name);
    if (key && !map.has(key)) map.set(key, item.id);
  }
  return map;
}

function buildRarityMap(items: Array<{ id: string; rarity: number }>): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) map.set(item.id, item.rarity);
  return map;
}

function dedupe<T>(items: T[]): T[] {
  return [...new Set(items)];
}

function resolveIds(
  names: string[],
  map: Map<string, string>,
  unmatched: Set<string>
): string[] {
  const ids: string[] = [];
  for (const name of names) {
    const id = map.get(normalizeNameKey(name));
    if (id) ids.push(id);
    else unmatched.add(name);
  }
  return dedupe(ids);
}

function resolveIdsQuiet(names: string[], map: Map<string, string>): string[] {
  const ids: string[] = [];
  for (const name of names) {
    const id = map.get(normalizeNameKey(name));
    if (id) ids.push(id);
  }
  return dedupe(ids);
}

function existingIds(ids: string[], existing: Set<string>): string[] {
  return ids.filter((id) => existing.has(id));
}

function nonEmpty(primary: string[], fallback: string[]): string[] {
  return primary.length > 0 ? primary : fallback;
}

function filterIds(ids: string[], exclude: Set<string>, betaSet: Set<string>): string[] {
  return dedupe(ids.filter((id) => !exclude.has(id) && !betaSet.has(id)));
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  async function worker(): Promise<void> {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      results[index] = await fn(items[index]);
    }
  }
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}

async function headOk(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      signal: AbortSignal.timeout(15000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function fetchJsonUrl<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  // JSON.parse returns any; the MediaWiki response shape is trusted here.
  return (await response.json()) as T;
}

async function enrichWeaponSplash(weapons: Weapon[]): Promise<{
  added: number;
  total: number;
}> {
  const missing = weapons.filter((weapon) => !weapon.splashUrl);
  let added = 0;
  await mapLimit(missing, 15, async (weapon) => {
    const url = `${SPLASH_BASE}/T_IconWeapon732_${weapon.id}_UI.webp`;
    if (await headOk(url)) {
      weapon.splashUrl = url;
      added++;
    }
  });
  const total = weapons.filter((weapon) => weapon.splashUrl).length;
  return { added, total };
}

async function fetchConveneListHtml(): Promise<string> {
  const url = `${FANDOM_API}?action=parse&page=Convene/List&prop=text&format=json`;
  const data = await fetchJsonUrl<ParseResponse>(url);
  const html = data.parse?.text?.['*'];
  if (!html) {
    throw new Error('Convene/List parse response contained no HTML text.');
  }
  return html;
}

async function fetchWikitext(titles: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const chunks = chunkArray(dedupe(titles), 40);
  for (const chunk of chunks) {
    const url =
      `${FANDOM_API}?action=query&prop=revisions&rvprop=content&rvslots=main` +
      `&format=json&redirects=1&titles=${encodeURIComponent(chunk.join('|'))}`;
    const data = await fetchJsonUrl<MediaWikiResponse>(url);

    const contentByTitle = new Map<string, string>();
    for (const page of Object.values(data.query?.pages ?? {})) {
      const content = page.revisions?.[0]?.slots?.main?.['*'];
      if (page.title && typeof content === 'string') {
        contentByTitle.set(page.title, content);
      }
    }

    const aliases = new Map<string, string>();
    for (const redirect of data.query?.redirects ?? []) {
      aliases.set(redirect.from, redirect.to);
    }
    for (const normalized of data.query?.normalized ?? []) {
      aliases.set(normalized.from, normalized.to);
    }

    for (const title of chunk) {
      let current = title;
      let content = '';
      for (let hop = 0; hop < 5; hop++) {
        const direct = contentByTitle.get(current);
        if (direct) {
          content = direct;
          break;
        }
        const next = aliases.get(current);
        if (!next) break;
        current = next;
      }
      if (!content) {
        const key = normalizeNameKey(title);
        for (const [candidate, value] of contentByTitle) {
          if (normalizeNameKey(candidate) === key) {
            content = value;
            break;
          }
        }
      }
      if (content) result.set(title, content);
    }
  }
  return result;
}

function enrichRows(
  rows: BannerRowEntry[],
  wikitext: Map<string, string>
): EnrichedEntry[] {
  const enriched: EnrichedEntry[] = [];
  for (const row of rows) {
    const content = wikitext.get(row.pageTitle) ?? '';
    if (!content) {
      console.warn(
        `[sync-convene] No wikitext for "${row.pageTitle}" (${row.category}); skipping.`
      );
      continue;
    }
    const convene = parseConvene(content);
    const pool = parsePool(content);
    const summary = parseSummary(content);
    const startDate =
      convene?.timeStart || dateFromTitle(row.pageTitle) || row.headerStartDate;
    const endDate = convene?.timeEnd || row.headerEndDate;
    const version = row.version || convene?.version || 'Unknown';
    enriched.push({ row, content, convene, pool, summary, startDate, endDate, version });
  }
  return enriched;
}

function featuredResolution(entry: EnrichedEntry, ctx: BuildContext): FeaturedResolution {
  if (entry.row.kind === 'resonator') {
    const five = resolveIds(entry.pool?.resonator5F ?? [], ctx.resonatorNameMap, ctx.unmatched);
    const four = resolveIds(entry.pool?.resonator4F ?? [], ctx.resonatorNameMap, ctx.unmatched);
    const off = resolveIds(entry.pool?.resonator4 ?? [], ctx.resonatorNameMap, ctx.unmatched);
    if (five.length === 0 && entry.summary) {
      const summaryIds = resolveIds(entry.summary.resonators, ctx.resonatorNameMap, ctx.unmatched);
      const summaryFive = summaryIds.filter((id) => ctx.resonatorRarity.get(id) === 5);
      const summaryFour = summaryIds.filter((id) => ctx.resonatorRarity.get(id) === 4);
      if (summaryFive.length > 0) five.push(...summaryFive);
      if (four.length === 0) four.push(...summaryFour);
    }
    return { five: dedupe(five), four: dedupe(four), off: dedupe(off), three: [] };
  }

  const five = resolveIds(entry.pool?.weapon5F ?? [], ctx.weaponNameMap, ctx.unmatched);
  const four = resolveIds(entry.pool?.weapon4F ?? [], ctx.weaponNameMap, ctx.unmatched);
  const off = resolveIds(entry.pool?.weapon4 ?? [], ctx.weaponNameMap, ctx.unmatched);
  const three = resolveIds(entry.pool?.weapon3 ?? [], ctx.weaponNameMap, ctx.unmatched);
  if (five.length === 0 && entry.summary) {
    const summaryIds = resolveIds(entry.summary.weapons, ctx.weaponNameMap, ctx.unmatched);
    const linkedIds = resolveIdsQuiet(entry.summary.resonators, ctx.weaponNameMap);
    const combinedIds = dedupe([...summaryIds, ...linkedIds]);
    const summaryFive = combinedIds.filter((id) => ctx.weaponRarity.get(id) === 5);
    const summaryFour = combinedIds.filter((id) => ctx.weaponRarity.get(id) === 4);
    if (summaryFive.length > 0) five.push(...summaryFive);
    if (four.length === 0) four.push(...summaryFour);
  }
  return { five: dedupe(five), four: dedupe(four), off: dedupe(off), three: dedupe(three) };
}

function compareDates(a: string, b: string): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function uniqueId(raw: string, used: Set<string>): string {
  const base = raw || 'banner';
  let candidate = base;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix++;
  }
  used.add(candidate);
  return candidate;
}

function buildLimitedRecords(enriched: EnrichedEntry[], ctx: BuildContext): LimitedResult {
  const seen = new Set<string>();
  const deduped: EnrichedEntry[] = [];
  for (const entry of enriched) {
    const key = `${entry.row.pageTitle}|${entry.startDate}|${entry.version}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(entry);
  }

  const regular: BannerUnit[] = [];
  const anniversaryGroups = new Map<string, BannerUnit>();
  for (const entry of deduped) {
    const isAnniversary =
      entry.row.category === 'anniversary-resonator' ||
      entry.row.category === 'anniversary-weapon';
    if (isAnniversary) {
      const key = `${entry.row.category}|${entry.version}|${entry.startDate}`;
      let unit = anniversaryGroups.get(key);
      if (!unit) {
        unit = {
          category: entry.row.category,
          poolType: entry.row.poolType,
          kind: entry.row.kind,
          version: entry.version,
          startDate: entry.startDate,
          endDate: entry.endDate,
          entries: [],
          isMultiChoice: true,
        };
        anniversaryGroups.set(key, unit);
      }
      unit.entries.push(entry);
      if (compareDates(entry.endDate, unit.endDate) > 0) unit.endDate = entry.endDate;
    } else {
      regular.push({
        category: entry.row.category,
        poolType: entry.row.poolType,
        kind: entry.row.kind,
        version: entry.version,
        startDate: entry.startDate,
        endDate: entry.endDate,
        entries: [entry],
        isMultiChoice: false,
      });
    }
  }

  const units = [...regular, ...anniversaryGroups.values()];
  units.sort(
    (a, b) =>
      compareDates(a.startDate, b.startDate) ||
      a.version.localeCompare(b.version) ||
      a.category.localeCompare(b.category)
  );

  let lastOffRes = existingIds(LAUNCH_4_RESONATORS, ctx.resonatorIds);
  let lastOffWeapon = existingIds(LAUNCH_4_WEAPONS, ctx.weaponIds);
  let lastThree = existingIds(LAUNCH_3_WEAPONS, ctx.weaponIds);

  const usedIds = new Set<string>();
  const records: ConveneBannerRecord[] = [];

  for (const unit of units) {
    const fiveSet = new Set<string>();
    const fourSet = new Set<string>();
    let off: string[] = [];
    let three: string[] = [];
    let bannerImageUrl = '';
    let title = '';
    let standardFive: string[] = [];

    for (const entry of unit.entries) {
      const resolution = featuredResolution(entry, ctx);
      resolution.five.forEach((id) => fiveSet.add(id));
      resolution.four.forEach((id) => fourSet.add(id));
      if (off.length === 0 && resolution.off.length > 0) off = resolution.off;
      if (three.length === 0 && resolution.three.length > 0) three = resolution.three;
      if (!bannerImageUrl && entry.row.imageUrl) bannerImageUrl = entry.row.imageUrl;
      if (!title) title = entry.row.displayTitle || entry.convene?.name || '';
      if (unit.kind === 'resonator' && standardFive.length === 0 && entry.pool?.resonator5) {
        const resolved = resolveIds(entry.pool.resonator5, ctx.resonatorNameMap, ctx.unmatched);
        if (resolved.length > 0) standardFive = resolved;
      }
    }

    const featuredFiveStarIds = [...fiveSet];
    const featuredFourStarIds = [...fourSet];

    if (unit.kind === 'resonator') {
      if (off.length > 0) {
        lastOffRes = dedupe([...off, ...featuredFourStarIds]);
      }
    } else {
      if (off.length > 0) {
        lastOffWeapon = dedupe([...off, ...featuredFourStarIds]);
      }
      if (three.length > 0) lastThree = three;
    }

    const betaSet =
      unit.kind === 'resonator' ? ctx.betaResonatorIds : ctx.betaWeaponIds;
    const isBeta = [...featuredFiveStarIds, ...featuredFourStarIds].some((id) =>
      betaSet.has(id)
    );

    const featuredFourSet = new Set(featuredFourStarIds);
    const offRes = filterIds(
      lastOffRes,
      unit.kind === 'resonator' ? featuredFourSet : new Set<string>(),
      ctx.betaResonatorIds
    );
    const offWeapon = filterIds(
      lastOffWeapon,
      unit.kind === 'weapon' ? featuredFourSet : new Set<string>(),
      ctx.betaWeaponIds
    );
    const threeStarWeaponIds = filterIds(lastThree, new Set<string>(), ctx.betaWeaponIds);

    const choiceBannerImages: Record<string, string> = {};
    if (unit.isMultiChoice) {
      for (const entry of unit.entries) {
        const resolution = featuredResolution(entry, ctx);
        for (const id of resolution.five) {
          if (!choiceBannerImages[id]) choiceBannerImages[id] = entry.row.imageUrl;
        }
      }
    }

    const rawId = unit.isMultiChoice
      ? `anniv-${unit.category}-${slugify(unit.version)}-${unit.startDate}`
      : `conv-${unit.poolType}-${slugify(unit.entries[0].row.pageTitle)}`;

    const standardFiveStarIds =
      unit.kind === 'resonator'
        ? standardFive.length > 0
          ? standardFive
          : [...STANDARD_5_RESONATORS]
        : [...STANDARD_5_WEAPONS];

    const record: ConveneBannerRecord = {
      id: uniqueId(rawId, usedIds),
      title: title || (unit.isMultiChoice ? `Anniversary ${unit.kind} Convene` : 'Convene'),
      version: unit.version || 'Unknown',
      phase: 1,
      startDate: unit.startDate,
      endDate: unit.endDate,
      category: unit.category,
      poolType: unit.poolType,
      isMultiChoice: unit.isMultiChoice,
      bannerImageUrl,
      featuredFiveStarIds,
      featuredFiveStarKind: unit.kind,
      featuredFourStarIds,
      featuredFourStarKind: unit.kind,
      standardFiveStarIds,
      offBannerFourStarResonatorIds: offRes,
      offBannerFourStarWeaponIds: offWeapon,
      threeStarWeaponIds,
      ...(unit.isMultiChoice ? { choiceBannerImages } : {}),
      ...(isBeta ? { isBeta: true } : {}),
      sortOrder: 0,
    };
    records.push(record);
  }

  const versionDates = new Map<string, string[]>();
  for (const record of records) {
    const version = record.version || 'Unknown';
    const dates = versionDates.get(version) ?? [];
    if (record.startDate && !dates.includes(record.startDate)) {
      dates.push(record.startDate);
      dates.sort();
      versionDates.set(version, dates);
    }
  }

  const fallbackPhase = new Map<string, number>();
  records.forEach((record, index) => {
    const version = record.version || 'Unknown';
    const dates = versionDates.get(version) ?? [];
    if (record.startDate) {
      const dateIndex = dates.indexOf(record.startDate);
      record.phase = dateIndex >= 0 ? dateIndex + 1 : 1;
    } else {
      const next = (fallbackPhase.get(version) ?? dates.length) + 1;
      fallbackPhase.set(version, next);
      record.phase = next;
    }
    record.sortOrder = index + 1;
  });

  return {
    records,
    lastOffRes: filterIds(lastOffRes, new Set<string>(), ctx.betaResonatorIds),
    lastOffWeapon: filterIds(lastOffWeapon, new Set<string>(), ctx.betaWeaponIds),
    lastThree: filterIds(lastThree, new Set<string>(), ctx.betaWeaponIds),
  };
}

const PRYDWEN_BANNERS_URL = 'https://www.prydwen.gg/wuthering-waves/banners';
const PRYDWEN_USER_AGENT = USER_AGENT;

function isNumericVersion(version: string): boolean {
  return /^\d+(?:\.\d+)*$/.test(version.trim());
}

function compareVersions(a: string, b: string): number {
  const left = a.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const right = b.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function parsePrydwenRange(value: string): { startDate: string; endDate: string } {
  const match =
    /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})\s*[\u2013\u2014-]\s*([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/.exec(
      value
    );
  if (!match) return { startDate: '', endDate: '' };
  const startMonth = MONTHS[match[1].toLowerCase()];
  const endMonth = MONTHS[match[4].toLowerCase()];
  if (!startMonth || !endMonth) return { startDate: '', endDate: '' };
  return {
    startDate: `${match[3]}-${startMonth}-${match[2].padStart(2, '0')}`,
    endDate: `${match[6]}-${endMonth}-${match[5].padStart(2, '0')}`,
  };
}

function extractPrydwenBannerArt(body: string): string {
  const artStart = body.search(
    /<div\b[^>]*class\s*=\s*["'][^"']*\bbanner-art\b/i
  );
  if (artStart < 0) return '';
  const rarityMatch = /<span\b[^>]*class\s*=\s*["']rarity["']/i.exec(
    body.slice(artStart)
  );
  const artEnd = rarityMatch
    ? artStart + rarityMatch.index
    : Math.min(body.length, artStart + 2500);
  const segment = body.slice(artStart, artEnd);
  const imgRe = /<img\b[^>]*>/gi;
  let imgMatch;
  while ((imgMatch = imgRe.exec(segment))) {
    const tag = imgMatch[0];
    if (/lightcone-card-image/i.test(tag)) continue;
    let src = decodeEntities(getAttr(tag, 'src')).trim();
    if (!src) continue;
    if (src.startsWith('//')) src = `https:${src}`;
    if (src.startsWith('https://')) return src;
  }
  return '';
}

function extractPrydwenRateUpNames(groupHtml: string): string[] {
  const names: string[] = [];
  const anchorRe =
    /<a\b[^>]*class\s*=\s*["'][^"']*\bfeatured-rate-up\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRe.exec(groupHtml))) {
    const name = stripTags(match[1]);
    if (name) names.push(name);
  }
  return dedupe(names);
}

function parsePrydwenBannerCards(html: string): PrydwenBannerCard[] {
  const cards: PrydwenBannerCard[] = [];
  const articleRe = /<article\b([^>]*)>([\s\S]*?)<\/article>/gi;
  let articleMatch;
  while ((articleMatch = articleRe.exec(html))) {
    const attrs = articleMatch[1];
    const body = articleMatch[2];
    if (!/data-banner-card\s*=\s*["']true["']/i.test(attrs)) continue;

    const categoryRaw = getAttr(attrs, 'data-category').toLowerCase();
    if (categoryRaw !== 'character' && categoryRaw !== 'weapon') continue;
    const section = getAttr(attrs, 'data-section').toLowerCase();
    if (section !== 'current' && section !== 'upcoming') continue;

    const nameMatch =
      /<p\b[^>]*class\s*=\s*["'][^"']*\bbanner-name\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(
        body
      );
    const name = nameMatch ? stripTags(nameMatch[1]) : '';
    if (!name) continue;

    const phaseMatch =
      /<span>\s*Patch\s+([\d.]+)(?:\s+Phase\s+(\d+))?\s*<\/span>/i.exec(body);
    if (!phaseMatch) continue;
    const version = phaseMatch[1];
    const phaseHint = phaseMatch[2] ? Number.parseInt(phaseMatch[2], 10) : 1;

    const startIso = getAttr(body, 'data-start-na');
    const endIso = getAttr(body, 'data-end-na');
    let startDate = /^(\d{4}-\d{2}-\d{2})/.exec(startIso)?.[1] ?? '';
    let endDate = /^(\d{4}-\d{2}-\d{2})/.exec(endIso)?.[1] ?? '';
    if (!startDate || !endDate) {
      const range = parsePrydwenRange(
        decodeEntities(getAttr(body, 'data-range-na'))
      );
      startDate = startDate || range.startDate;
      endDate = endDate || range.endDate;
    }
    if (!startDate || !endDate) continue;

    const rateUpStart = body.search(
      /aria-label\s*=\s*["']Featured Rate Up["']/i
    );
    const secondaryStart = body.search(
      /aria-label\s*=\s*["']Secondary Rate Up["']/i
    );
    const fiveGroupHtml =
      rateUpStart >= 0
        ? body.slice(
            rateUpStart,
            secondaryStart > rateUpStart ? secondaryStart : undefined
          )
        : '';
    const fourGroupHtml =
      secondaryStart >= 0 ? body.slice(secondaryStart) : '';

    cards.push({
      category: categoryRaw,
      name,
      imageUrl: extractPrydwenBannerArt(body),
      version,
      phaseHint: Number.isFinite(phaseHint) && phaseHint > 0 ? phaseHint : 1,
      startDate,
      endDate,
      featuredFiveNames: extractPrydwenRateUpNames(fiveGroupHtml),
      featuredFourNames: extractPrydwenRateUpNames(fourGroupHtml),
    });
  }
  return cards;
}

async function fetchPrydwenBannersHtml(): Promise<string> {
  const response = await fetch(PRYDWEN_BANNERS_URL, {
    headers: {
      'User-Agent': PRYDWEN_USER_AGENT,
      Accept: 'text/html,application/xhtml+xml',
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${PRYDWEN_BANNERS_URL}`);
  }
  return response.text();
}

function buildPrydwenFallbackBanners(
  existing: ConveneBannerRecord[],
  html: string,
  resonators: Resonator[],
  weapons: Weapon[],
  ctx: BuildContext
): ConveneBannerRecord[] {
  const cards = parsePrydwenBannerCards(html);
  if (cards.length === 0) return [];

  const existingKeys = new Set<string>();
  let maxVersion = '0';
  let maxSortOrder = 0;
  for (const record of existing) {
    const primary = record.featuredFiveStarIds[0] ?? '';
    existingKeys.add(`${record.poolType}|${primary}|${record.startDate}`);
    if (maxSortOrder < record.sortOrder) maxSortOrder = record.sortOrder;
    if (isNumericVersion(record.version) && compareVersions(record.version, maxVersion) > 0) {
      maxVersion = record.version;
    }
  }

  const latestLimited = [...existing]
    .filter(
      (record) =>
        record.poolType === 'featured-resonator' ||
        record.poolType === 'featured-weapon'
    )
    .sort((a, b) => b.sortOrder - a.sortOrder);
  const latestRes = latestLimited.find(
    (record) => record.poolType === 'featured-resonator'
  );
  const latestWeapon = latestLimited.find(
    (record) => record.poolType === 'featured-weapon'
  );
  const baseOffRes = filterIds(
    dedupe([
      ...(latestRes?.offBannerFourStarResonatorIds ??
        existingIds(LAUNCH_4_RESONATORS, ctx.resonatorIds)),
      ...(latestRes?.featuredFourStarIds ?? []),
    ]),
    new Set<string>(),
    ctx.betaResonatorIds
  );
  const baseOffWeapon = filterIds(
    dedupe([
      ...(latestWeapon?.offBannerFourStarWeaponIds ??
        existingIds(LAUNCH_4_WEAPONS, ctx.weaponIds)),
      ...(latestWeapon?.featuredFourStarIds ?? []),
    ]),
    new Set<string>(),
    ctx.betaWeaponIds
  );
  const baseThree = filterIds(
    latestWeapon?.threeStarWeaponIds ??
      existingIds(LAUNCH_3_WEAPONS, ctx.weaponIds),
    new Set<string>(),
    ctx.betaWeaponIds
  );

  const resonatorById = new Map(resonators.map((item) => [item.id, item]));
  const weaponById = new Map(weapons.map((item) => [item.id, item]));
  const usedIds = new Set(existing.map((record) => record.id));
  const generatedKeys = new Set<string>();

  const sortedCards = [...cards].sort(
    (a, b) =>
      compareDates(a.startDate, b.startDate) ||
      compareVersions(a.version, b.version) ||
      a.category.localeCompare(b.category) ||
      a.name.localeCompare(b.name)
  );

  const created: ConveneBannerRecord[] = [];
  for (const card of sortedCards) {
    if (compareVersions(card.version, maxVersion) < 0) continue;
    if (card.featuredFiveNames.length === 0) continue;

    const kind: 'resonator' | 'weapon' =
      card.category === 'character' ? 'resonator' : 'weapon';
    const poolType: ConvenePoolType =
      kind === 'resonator' ? 'featured-resonator' : 'featured-weapon';
    const category: ConveneBannerCategory = poolType;
    const nameMap =
      kind === 'resonator' ? ctx.resonatorNameMap : ctx.weaponNameMap;
    const rarityMap =
      kind === 'resonator' ? ctx.resonatorRarity : ctx.weaponRarity;

    const featuredFiveStarIds = resolveIds(
      card.featuredFiveNames,
      nameMap,
      ctx.unmatched
    ).filter((id) => rarityMap.get(id) === 5);
    if (featuredFiveStarIds.length === 0) {
      console.warn(
        `[sync-convene] Prydwen banner "${card.name}" had no resolvable 5-star featured item; skipping.`
      );
      continue;
    }
    const featuredFourStarIds = resolveIds(
      card.featuredFourNames,
      nameMap,
      ctx.unmatched
    ).filter((id) => rarityMap.get(id) === 4);

    const dedupeKey = `${poolType}|${featuredFiveStarIds[0]}|${card.startDate}`;
    if (existingKeys.has(dedupeKey) || generatedKeys.has(dedupeKey)) continue;
    generatedKeys.add(dedupeKey);

    const catalogItem =
      kind === 'resonator'
        ? resonatorById.get(featuredFiveStarIds[0])
        : weaponById.get(featuredFiveStarIds[0]);
    const displayName = catalogItem?.name || card.name;
    const fallbackImage =
      kind === 'resonator'
        ? resonatorById.get(featuredFiveStarIds[0])?.portraitUrl ||
          resonatorById.get(featuredFiveStarIds[0])?.iconUrl ||
          ''
        : weaponById.get(featuredFiveStarIds[0])?.splashUrl ||
          weaponById.get(featuredFiveStarIds[0])?.iconUrl ||
          '';
    const title =
      kind === 'resonator'
        ? `${displayName} Convene`
        : `Absolute Pulsation: ${displayName}`;

    const featuredFour = new Set(featuredFourStarIds);
    const offRes = filterIds(
      baseOffRes,
      kind === 'resonator' ? featuredFour : new Set<string>(),
      ctx.betaResonatorIds
    );
    const offWeapon = filterIds(
      baseOffWeapon,
      kind === 'weapon' ? featuredFour : new Set<string>(),
      ctx.betaWeaponIds
    );
    const threeStarWeaponIds = filterIds(
      baseThree,
      new Set<string>(),
      ctx.betaWeaponIds
    );

    const betaSet =
      kind === 'resonator' ? ctx.betaResonatorIds : ctx.betaWeaponIds;
    const isBeta = [...featuredFiveStarIds, ...featuredFourStarIds].some((id) =>
      betaSet.has(id)
    );

    const rawId = `conv-${poolType}-${slugify(displayName)}-${card.startDate}`;
    created.push({
      id: uniqueId(rawId, usedIds),
      title,
      version: card.version,
      phase: card.phaseHint,
      startDate: card.startDate,
      endDate: card.endDate,
      category,
      poolType,
      isMultiChoice: false,
      bannerImageUrl: card.imageUrl || fallbackImage,
      featuredFiveStarIds,
      featuredFiveStarKind: kind,
      featuredFourStarIds,
      featuredFourStarKind: kind,
      standardFiveStarIds:
        kind === 'resonator'
          ? [...STANDARD_5_RESONATORS]
          : [...STANDARD_5_WEAPONS],
      offBannerFourStarResonatorIds: offRes,
      offBannerFourStarWeaponIds: offWeapon,
      threeStarWeaponIds,
      ...(isBeta ? { isBeta: true } : {}),
      sortOrder: 0,
    });
  }

  created.sort(
    (a, b) =>
      compareDates(a.startDate, b.startDate) ||
      compareVersions(a.version, b.version) ||
      a.category.localeCompare(b.category) ||
      a.id.localeCompare(b.id)
  );
  created.forEach((record, index) => {
    record.sortOrder = maxSortOrder + index + 1;
  });

  const versionDates = new Map<string, string[]>();
  for (const record of [...existing, ...created]) {
    if (!record.startDate || !isNumericVersion(record.version)) continue;
    const dates = versionDates.get(record.version) ?? [];
    if (!dates.includes(record.startDate)) {
      dates.push(record.startDate);
      dates.sort();
      versionDates.set(record.version, dates);
    }
  }
  for (const record of created) {
    const dates = versionDates.get(record.version) ?? [];
    const idx = dates.indexOf(record.startDate);
    if (idx >= 0) record.phase = idx + 1;
  }

  return created;
}

function buildStandardBanners(
  html: string,
  limited: LimitedResult,
  ctx: BuildContext
): ConveneBannerRecord[] {
  const offRes = nonEmpty(
    limited.lastOffRes,
    existingIds(LAUNCH_4_RESONATORS, ctx.resonatorIds)
  );
  const offWeapon = nonEmpty(
    limited.lastOffWeapon,
    existingIds(LAUNCH_4_WEAPONS, ctx.weaponIds)
  );
  const three = nonEmpty(
    limited.lastThree,
    existingIds(LAUNCH_3_WEAPONS, ctx.weaponIds)
  );

  return [
    {
      id: 'standard-tidal-chorus',
      title: 'Tidal Chorus',
      version: 'Permanent',
      phase: 0,
      startDate: '',
      endDate: '',
      category: 'standard-resonator',
      poolType: 'standard-resonator',
      isMultiChoice: false,
      bannerImageUrl: findStandardImage(html, 'Tidal Chorus'),
      featuredFiveStarIds: [...STANDARD_5_RESONATORS],
      featuredFiveStarKind: 'resonator',
      featuredFourStarIds: [...offRes],
      featuredFourStarKind: 'resonator',
      standardFiveStarIds: [...STANDARD_5_RESONATORS],
      offBannerFourStarResonatorIds: [...offRes],
      offBannerFourStarWeaponIds: [...offWeapon],
      threeStarWeaponIds: [...three],
      sortOrder: 0,
    },
    {
      id: 'standard-weapon-convene',
      title: 'Standard Weapon Convene',
      version: 'Permanent',
      phase: 0,
      startDate: '',
      endDate: '',
      category: 'standard-weapon',
      poolType: 'standard-weapon',
      isMultiChoice: false,
      bannerImageUrl: findStandardImage(html, 'Standard Weapon Convene'),
      featuredFiveStarIds: [...STANDARD_5_WEAPONS],
      featuredFiveStarKind: 'weapon',
      featuredFourStarIds: [...offWeapon],
      featuredFourStarKind: 'weapon',
      standardFiveStarIds: [...STANDARD_5_WEAPONS],
      offBannerFourStarResonatorIds: [...offRes],
      offBannerFourStarWeaponIds: [...offWeapon],
      threeStarWeaponIds: [...three],
      sortOrder: 0,
    },
  ];
}

function buildBetaBanners(
  existingRecords: ConveneBannerRecord[],
  resonators: Resonator[],
  weapons: Weapon[],
  limited: LimitedResult,
  ctx: BuildContext
): ConveneBannerRecord[] {
  const coveredResonators = new Set<string>();
  const coveredWeapons = new Set<string>();
  for (const record of existingRecords) {
    if (record.featuredFiveStarKind === 'resonator') {
      record.featuredFiveStarIds.forEach((id) => coveredResonators.add(id));
    } else {
      record.featuredFiveStarIds.forEach((id) => coveredWeapons.add(id));
    }
  }

  const offRes = nonEmpty(
    limited.lastOffRes,
    existingIds(LAUNCH_4_RESONATORS, ctx.resonatorIds)
  );
  const offWeapon = nonEmpty(
    limited.lastOffWeapon,
    existingIds(LAUNCH_4_WEAPONS, ctx.weaponIds)
  );
  const three = nonEmpty(
    limited.lastThree,
    existingIds(LAUNCH_3_WEAPONS, ctx.weaponIds)
  );

  const usedIds = new Set<string>(existingRecords.map((record) => record.id));
  const records: ConveneBannerRecord[] = [];
  let sortOrder = 9000;

  const betaResonators = resonators.filter(
    (resonator) =>
      resonator.isBeta && resonator.rarity === 5 && !coveredResonators.has(resonator.id)
  );
  for (const resonator of betaResonators) {
    records.push({
      id: uniqueId(`beta-resonator-${resonator.id}`, usedIds),
      title: `${resonator.name} Convene`,
      version: 'Beta',
      phase: 0,
      startDate: '',
      endDate: '',
      category: 'featured-resonator',
      poolType: 'featured-resonator',
      isMultiChoice: false,
      bannerImageUrl: resonator.portraitUrl || resonator.iconUrl || '',
      featuredFiveStarIds: [resonator.id],
      featuredFiveStarKind: 'resonator',
      featuredFourStarIds: [],
      featuredFourStarKind: 'resonator',
      standardFiveStarIds: [...STANDARD_5_RESONATORS],
      offBannerFourStarResonatorIds: [...offRes],
      offBannerFourStarWeaponIds: [...offWeapon],
      threeStarWeaponIds: [...three],
      isBeta: true,
      sortOrder: sortOrder++,
    });
  }

  const betaWeapons = weapons.filter(
    (weapon) => weapon.isBeta && weapon.rarity === 5 && !coveredWeapons.has(weapon.id)
  );
  for (const weapon of betaWeapons) {
    records.push({
      id: uniqueId(`beta-weapon-${weapon.id}`, usedIds),
      title: `${weapon.name} Convene`,
      version: 'Beta',
      phase: 0,
      startDate: '',
      endDate: '',
      category: 'featured-weapon',
      poolType: 'featured-weapon',
      isMultiChoice: false,
      bannerImageUrl: weapon.splashUrl || weapon.iconUrl || '',
      featuredFiveStarIds: [weapon.id],
      featuredFiveStarKind: 'weapon',
      featuredFourStarIds: [],
      featuredFourStarKind: 'weapon',
      standardFiveStarIds: [...STANDARD_5_WEAPONS],
      offBannerFourStarResonatorIds: [...offRes],
      offBannerFourStarWeaponIds: [...offWeapon],
      threeStarWeaponIds: [...three],
      isBeta: true,
      sortOrder: sortOrder++,
    });
  }

  return records;
}

async function main(): Promise<void> {
  console.log('[sync-convene] Reading local bundles...');
  const resonators = await readJson<Resonator[]>('resonators.json');
  const weapons = await readJson<Weapon[]>('weapons.json');
  const manifest = await readJson<DataManifest>('manifest.json');

  // Step A: enrich missing 732px weapon splash art.
  const splash = await enrichWeaponSplash(weapons);
  console.log(
    `[sync-convene] Weapon splash art: ${splash.added} added, ${splash.total} total.`
  );

  // Step B: scrape Convene/List + banner wikitext from Fandom.
  const html = await fetchConveneListHtml();
  const rows = parseConveneListHtml(html);
  console.log(`[sync-convene] Parsed ${rows.length} banner rows from Convene/List.`);

  const pageTitles = dedupe([
    ...rows.map((row) => row.pageTitle),
    'Tidal Chorus',
    'Standard Weapon Convene',
  ]);
  const wikitext = await fetchWikitext(pageTitles);
  console.log(
    `[sync-convene] Fetched wikitext for ${wikitext.size}/${pageTitles.length} pages.`
  );

  const unmatched = new Set<string>();
  const ctx: BuildContext = {
    resonatorNameMap: buildNameMap(resonators),
    weaponNameMap: buildNameMap(weapons),
    resonatorRarity: buildRarityMap(resonators),
    weaponRarity: buildRarityMap(weapons),
    resonatorIds: new Set(resonators.map((resonator) => resonator.id)),
    weaponIds: new Set(weapons.map((weapon) => weapon.id)),
    betaResonatorIds: new Set(
      resonators.filter((resonator) => resonator.isBeta).map((resonator) => resonator.id)
    ),
    betaWeaponIds: new Set(
      weapons.filter((weapon) => weapon.isBeta).map((weapon) => weapon.id)
    ),
    unmatched,
  };

  const enriched = enrichRows(rows, wikitext);
  const limited = buildLimitedRecords(enriched, ctx);
  try {
    const prydwenHtml = await fetchPrydwenBannersHtml();
    const prydwenRecords = buildPrydwenFallbackBanners(
      limited.records,
      prydwenHtml,
      resonators,
      weapons,
      ctx
    );
    if (prydwenRecords.length > 0) {
      limited.records.push(...prydwenRecords);
      console.log(
        `[sync-convene] Added ${prydwenRecords.length} latest/upcoming banners from Prydwen fallback.`
      );
    }
  } catch (error) {
    console.warn(
      `[sync-convene] Prydwen banner fallback skipped: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
  const standard = buildStandardBanners(html, limited, ctx);
  const beta = buildBetaBanners(limited.records, resonators, weapons, limited, ctx);

  const banners = [...standard, ...limited.records, ...beta];
  banners.sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));

  // Recompute the manifest hash over every bundle, including banners.
  const [echoes, sonataSets, monsters, items, worldMaps, archive, icons] =
    await Promise.all([
      readJson<unknown>('echoes.json'),
      readJson<unknown>('sonata-sets.json'),
      readJson<unknown>('monsters.json'),
      readJson<unknown>('items.json'),
      readJson<unknown>('world-maps.json'),
      readJson<unknown>('archive.json'),
      readJson<unknown>('icons.json'),
    ]);

  let characterBuilds: unknown[] = [];
  try {
    characterBuilds = await readJson<unknown[]>('character-builds.json');
  } catch {
    characterBuilds = [];
  }

  let tacetCatalog: unknown = null;
  try {
    tacetCatalog = await readJson<unknown>('tacet-fields.json');
  } catch {
    tacetCatalog = null;
  }

  const contentHash = createHash('sha256')
    .update(
      JSON.stringify({
        resonators,
        weapons,
        echoes,
        sonataSets,
        monsters,
        items,
        worldMaps,
        archive,
        icons,
        conveneBanners: banners,
        characterBuilds,
        tacetCatalog,
      })
    )
    .digest('hex')
    .slice(0, 16);

  const nextManifest: DataManifest = {
    ...manifest,
    schemaVersion: 9,
    syncedAt: new Date().toISOString(),
    contentHash,
    counts: {
      ...manifest.counts,
      weapons: weapons.length,
      conveneBanners: banners.length,
      characterBuilds: characterBuilds.length,
    },
  };

  await Promise.all([
    writeFile(
      resolve(OUT_DIR, 'convene-banners.json'),
      JSON.stringify(banners, null, 2)
    ),
    writeFile(resolve(OUT_DIR, 'weapons.json'), JSON.stringify(weapons, null, 2)),
    writeFile(resolve(OUT_DIR, 'manifest.json'), JSON.stringify(nextManifest, null, 2)),
  ]);

  console.log(`[sync-convene] Wrote ${banners.length} banners.`);
  console.log(`[sync-convene] Manifest hash: ${contentHash}`);
  if (unmatched.size > 0) {
    console.warn(
      `[sync-convene] Unmatched item names (${unmatched.size}): ${[...unmatched].join(', ')}`
    );
  }
}

main().catch((error) => {
  console.error('[sync-convene] Fatal error:', error);
  process.exit(1);
});

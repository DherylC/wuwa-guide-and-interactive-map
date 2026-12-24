import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

interface ResonatorEntry {
  id: string;
  slug: string;
  name: string;
  rarity: 4 | 5;
  [key: string]: unknown;
}

interface WeaponEntry {
  id: string;
  slug: string;
  name: string;
  rarity: number;
}

interface SonataEntry {
  id: string;
  name: string;
}

interface EchoEntry {
  id: string;
  slug: string;
  name: string;
}

interface ManifestEntry {
  schemaVersion: number;
  gameVersion: string;
  syncedAt: string;
  source: string;
  contentHash: string;
  counts: Record<string, number>;
}

interface CharacterWeaponRec {
  weaponId?: string;
  weaponName: string;
  refinement: number;
  percentage: string;
  percentageAlt?: string;
  isSignature?: boolean;
  comment: string;
}

interface CharacterEchoSetRec {
  type: string;
  sonataSetIds: string[];
  sonataSetNames: string[];
  mainEchoId?: string;
  mainEchoName?: string;
  percentage: string;
  comment: string;
}

interface CharacterEchoStatRec {
  pattern: '4-3-3-1-1' | '4-4-1-1-1';
  cost4: string;
  cost3: string;
  cost1: string;
  substatPriority: string[];
  comment: string;
}

interface CharacterEndgameStat {
  label: string;
  value: string;
  note?: string;
}

interface CharacterSkillPriority {
  order: string[];
  comment: string;
}

interface CharacterTeamSlotOption {
  resonatorId?: string;
  name: string;
}

interface CharacterTeamRec {
  id: string;
  name: string;
  slots: Array<{ options: CharacterTeamSlotOption[] }>;
  comment: string;
}

interface CharacterSynergyRec {
  options: CharacterTeamSlotOption[];
  comment: string;
}

interface CharacterRotationSection {
  heading: string;
  paragraphs: string[];
}

interface CharacterBuildGuide {
  resonatorId: string;
  slug: string;
  resonatorName: string;
  source: 'prydwen';
  updatedVersion?: string;
  updatedAt?: string;
  weapons: CharacterWeaponRec[];
  echoSets: CharacterEchoSetRec[];
  echoStats: CharacterEchoStatRec[];
  endgameStats: CharacterEndgameStat[];
  skillPriority: CharacterSkillPriority | null;
  teams: CharacterTeamRec[];
  synergies: CharacterSynergyRec[];
  rotationSections: CharacterRotationSection[];
}

const DATA_DIR = resolve(process.cwd(), 'public', 'data', 'v1');
const PRYDWEN_BASE = 'https://www.prydwen.gg/wuthering-waves/characters';

function decodeHtml(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&#38;/g, '&')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#8212;|&mdash;/gi, '—')
    .replace(/&ndash;|&#8211;/gi, '–')
    .replace(/&ge;|≥/g, '≥')
    .replace(/&le;|≤/g, '≤');
}

function stripTags(html: string): string {
  return decodeHtml(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function normKey(raw: string): string {
  return decodeHtml(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function extractBalancedJson(source: string, startIdx: number): string | null {
  const openChar = source[startIdx];
  if (openChar !== '[' && openChar !== '{') return null;
  const closeChar = openChar === '[' ? ']' : '}';
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startIdx; i < source.length; i++) {
    const ch = source[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === openChar) depth++;
    if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return source.slice(startIdx, i + 1);
      }
    }
  }
  return null;
}

function extractJsonProp<T>(
  fullText: string,
  propName: string
): T | null {
  const marker = `"${propName}":`;
  let searchFrom = 0;
  while (searchFrom < fullText.length) {
    const idx = fullText.indexOf(marker, searchFrom);
    if (idx === -1) return null;
    const valStart = idx + marker.length;
    const first = fullText[valStart];
    if (first === '[' || first === '{') {
      const jsonStr = extractBalancedJson(fullText, valStart);
      if (jsonStr) {
        try {
          return JSON.parse(jsonStr) as T;
        } catch {
          // Try next occurrence if malformed
        }
      }
    } else if (first === '"') {
      // Quoted string or $ref
      let i = valStart + 1;
      let esc = false;
      while (i < fullText.length) {
        if (esc) {
          esc = false;
        } else if (fullText[i] === '\\') {
          esc = true;
        } else if (fullText[i] === '"') {
          try {
            return JSON.parse(fullText.slice(valStart, i + 1)) as T;
          } catch {
            break;
          }
        }
        i++;
      }
    }
    searchFrom = idx + marker.length;
  }
  return null;
}

function decodeRscStream(html: string): {
  fullText: string;
  flightRefs: Map<string, string>;
} {
  const chunks: string[] = [];
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g)) {
    try {
      chunks.push(JSON.parse(`"${m[1]}"`) as string);
    } catch {
      // Skip malformed chunk
    }
  }
  const fullText = chunks.join('');
  const flightRefs = new Map<string, string>();
  const markerRegex = /([0-9a-f]+):T([0-9a-f]+),/g;
  for (const m of fullText.matchAll(markerRegex)) {
    const id = m[1];
    const byteLen = Number.parseInt(m[2], 16);
    const startIdx = (m.index ?? 0) + m[0].length;
    if (!Number.isFinite(byteLen) || byteLen <= 0) continue;
    const sliceBuf = Buffer.from(fullText.slice(startIdx, startIdx + byteLen * 2), 'utf8');
    const payload = sliceBuf.subarray(0, byteLen).toString('utf8');
    flightRefs.set(`$${id}`, payload);
  }
  return { fullText, flightRefs };
}

function parseEndgameStatsHtml(html: string): CharacterEndgameStat[] {
  const stats: CharacterEndgameStat[] = [];
  if (!html) return stats;
  const topLiRegex = /<li><p>([\s\S]*?)<\/p>([\s\S]*?)<\/li>/gi;
  for (const m of html.matchAll(topLiRegex)) {
    const rawMain = stripTags(m[1]);
    const colonIdx = rawMain.indexOf(':');
    if (colonIdx === -1) continue;
    const label = rawMain.slice(0, colonIdx).trim();
    const value = rawMain.slice(colonIdx + 1).trim();
    if (!label || !value || label.length > 40) continue;
    const noteMatch = m[2]?.match(/<ul>([\s\S]*?)<\/ul>/i);
    const note = noteMatch ? stripTags(noteMatch[1]) : undefined;
    stats.push({ label, value, ...(note ? { note } : {}) });
  }
  return stats;
}

function parseRotationHtml(html: string): CharacterRotationSection[] {
  if (!html) return [];
  const sections: CharacterRotationSection[] = [];
  let current: CharacterRotationSection = {
    heading: 'Rotation & Gameplay',
    paragraphs: [],
  };

  const blockRegex = /<(h[1-6]|p|li)[^>]*>([\s\S]*?)<\/\1>/gi;
  for (const m of html.matchAll(blockRegex)) {
    const tag = m[1].toLowerCase();
    const text = stripTags(m[2]);
    if (!text) continue;
    if (tag.startsWith('h')) {
      if (current.paragraphs.length > 0) {
        sections.push(current);
      }
      current = { heading: text, paragraphs: [] };
    } else {
      if (!current.paragraphs.includes(text)) {
        current.paragraphs.push(text);
      }
    }
  }
  if (current.paragraphs.length > 0) {
    sections.push(current);
  }
  return sections;
}

function mapResonatorToPrydwenSlug(
  r: ResonatorEntry,
  availableSlugs: Set<string>
): string | null {
  if (availableSlugs.has(r.slug)) return r.slug;
  if (r.slug === 'shorekeeper' && availableSlugs.has('the-shorekeeper')) {
    return 'the-shorekeeper';
  }
  if (r.slug.startsWith('rover-')) {
    const parts = r.slug.split('-');
    const shortSlug = `${parts[0]}-${parts[1]}`;
    if (availableSlugs.has(shortSlug)) return shortSlug;
  }
  const byName = r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (availableSlugs.has(byName)) return byName;
  return null;
}

async function fetchPrydwenCharacterSlugs(): Promise<Set<string>> {
  const res = await fetch(`${PRYDWEN_BASE}/`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
  });
  if (!res.ok) {
    throw new Error(`Prydwen character index failed (${res.status})`);
  }
  const html = await res.text();
  const slugs = new Set<string>();
  for (const m of html.matchAll(/\/wuthering-waves\/characters\/([a-z0-9-]+)/g)) {
    slugs.add(m[1]);
  }
  return slugs;
}

async function runSync(): Promise<void> {
  console.log('[sync-builds] Loading existing catalog JSONs...');
  const [resonatorsRaw, weaponsRaw, sonatasRaw, echoesRaw, manifestRaw] =
    await Promise.all([
      readFile(resolve(DATA_DIR, 'resonators.json'), 'utf8'),
      readFile(resolve(DATA_DIR, 'weapons.json'), 'utf8'),
      readFile(resolve(DATA_DIR, 'sonata-sets.json'), 'utf8'),
      readFile(resolve(DATA_DIR, 'echoes.json'), 'utf8'),
      readFile(resolve(DATA_DIR, 'manifest.json'), 'utf8'),
    ]);

  const resonators = JSON.parse(resonatorsRaw) as ResonatorEntry[];
  const weapons = JSON.parse(weaponsRaw) as WeaponEntry[];
  const sonataSets = JSON.parse(sonatasRaw) as SonataEntry[];
  const echoes = JSON.parse(echoesRaw) as EchoEntry[];
  const manifest = JSON.parse(manifestRaw) as ManifestEntry;

  const weaponByKey = new Map<string, WeaponEntry>();
  for (const w of weapons) {
    weaponByKey.set(normKey(w.name), w);
    weaponByKey.set(normKey(w.slug), w);
  }

  const sonataByKey = new Map<string, SonataEntry>();
  for (const s of sonataSets) {
    sonataByKey.set(normKey(s.name), s);
  }

  const echoByKey = new Map<string, EchoEntry>();
  for (const e of echoes) {
    echoByKey.set(normKey(e.name), e);
    echoByKey.set(normKey(e.slug), e);
  }

  const resByPrydwenKey = new Map<string, ResonatorEntry>();
  for (const r of resonators) {
    resByPrydwenKey.set(normKey(r.slug), r);
    resByPrydwenKey.set(normKey(r.name), r);
    if (r.slug === 'shorekeeper') {
      resByPrydwenKey.set(normKey('the-shorekeeper'), r);
      resByPrydwenKey.set(normKey('The Shorekeeper'), r);
    }
    if (r.slug.startsWith('rover-') && r.slug.split('-').length === 2) {
      resByPrydwenKey.set(normKey(r.slug), r);
      resByPrydwenKey.set(normKey(r.name), r);
    }
  }

  const resolveTeammateOptions = (rawCsv: string | undefined): CharacterTeamSlotOption[] => {
    if (!rawCsv) return [];
    return rawCsv
      .split(',')
      .map((token) => token.trim())
      .filter(Boolean)
      .map((token) => {
        const found = resByPrydwenKey.get(normKey(token));
        return {
          ...(found ? { resonatorId: found.id } : {}),
          name: found?.name ?? token.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        };
      });
  };

  console.log('[sync-builds] Discovering Prydwen character pages...');
  const prydwenSlugs = await fetchPrydwenCharacterSlugs();
  console.log(`[sync-builds] Found ${prydwenSlugs.size} Prydwen character slugs.`);

  const cacheBySlug = new Map<string, Omit<CharacterBuildGuide, 'resonatorId' | 'slug' | 'resonatorName'>>();
  const matchedPairs: Array<{ resonator: ResonatorEntry; prydwenSlug: string }> = [];

  for (const r of resonators) {
    const pSlug = mapResonatorToPrydwenSlug(r, prydwenSlugs);
    if (pSlug) {
      matchedPairs.push({ resonator: r, prydwenSlug: pSlug });
    }
  }

  const uniqueSlugsToFetch = [...new Set(matchedPairs.map((p) => p.prydwenSlug))];
  const batchSize = 5;

  for (let i = 0; i < uniqueSlugsToFetch.length; i += batchSize) {
    const batch = uniqueSlugsToFetch.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (pSlug) => {
        try {
          const res = await fetch(`${PRYDWEN_BASE}/${pSlug}`, {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            },
          });
          if (!res.ok) return;
          const html = await res.text();
          const { fullText, flightRefs } = decodeRscStream(html);

          const rawWeapons =
            extractJsonProp<
              Array<{
                Weapon?: string;
                Dupes?: number;
                Percentage?: string;
                Percentage_2?: string;
                Comment?: string;
              }>
            >(fullText, 'weaponBuilds') ?? [];

          const rawEchoBuilds =
            extractJsonProp<
              Array<{
                Type?: string;
                Set?: string;
                Percentage?: string;
                Set_small_1?: string;
                Set_small_2?: string;
                Set_small_3?: string;
                Set_small_4?: string;
                Set_small_5?: string;
                Comment?: string;
              }>
            >(fullText, 'echoBuilds') ?? [];

          const rawEchoStats =
            extractJsonProp<
              Array<{
                Format?: number;
                Slot_4?: string;
                Echo_1?: string;
                Echo_2?: string;
                Echo_3?: string;
                Substats?: string;
                Comment?: string;
              }>
            >(fullText, 'echoStatBuilds') ?? [];

          const rawSkillOrders =
            extractJsonProp<
              Array<{ Order?: string; Comments?: string }>
            >(fullText, 'skillOrders') ?? [];

          const rawTeams =
            extractJsonProp<
              Array<{
                ID?: number;
                Name?: string;
                Member_1?: string;
                Member_2?: string;
                Member_3?: string;
                Comments?: string;
              }>
            >(fullText, 'teams') ?? [];

          const rawSynergies =
            extractJsonProp<
              Array<{ Synergy?: string; Comment?: string }>
            >(fullText, 'synergies') ?? [];

          const rawCalcs =
            extractJsonProp<
              Array<{ ranking?: { echo_main?: string; set_1?: string; set_2?: string } }>
            >(fullText, 'calcs') ?? [];

          const rawEndgame = extractJsonProp<string>(fullText, 'endgameStats') ?? '';
          const rawRotationsRef = extractJsonProp<string>(fullText, 'rotations') ?? '';
          const rawRotationsHtml = rawRotationsRef.startsWith('$')
            ? flightRefs.get(rawRotationsRef) ?? ''
            : rawRotationsRef;

          const lastUpdate = extractJsonProp<{ build?: number | string }>(
            fullText,
            'lastUpdate'
          );
          const updatedAt = extractJsonProp<string>(fullText, 'updatedAt') ?? undefined;

          const calcMainEcho = rawCalcs[0]?.ranking?.echo_main ?? '';
          const calcSet1 = rawCalcs[0]?.ranking?.set_1 ?? '';

          const weaponRecs: CharacterWeaponRec[] = rawWeapons
            .filter((w) => w.Weapon)
            .map((w, idx) => {
              const name = w.Weapon ?? '';
              const matched = weaponByKey.get(normKey(name));
              return {
                ...(matched ? { weaponId: matched.id } : {}),
                weaponName: matched?.name ?? name,
                refinement: typeof w.Dupes === 'number' && w.Dupes > 0 ? w.Dupes : 1,
                percentage: w.Percentage ?? '',
                ...(w.Percentage_2 ? { percentageAlt: w.Percentage_2 } : {}),
                isSignature: idx === 0 && (w.Percentage ?? '').includes('100'),
                comment: stripTags(w.Comment ?? ''),
              };
            });

          const echoSetRecs: CharacterEchoSetRec[] = rawEchoBuilds.map((eb, idx) => {
            const setNamesRaw = [
              eb.Set,
              eb.Set_small_1,
              eb.Set_small_2,
              eb.Set_small_3,
              eb.Set_small_4,
              eb.Set_small_5,
            ]
              .map((s) => (s ?? '').trim())
              .filter(Boolean);

            const uniqueNames = [...new Set(setNamesRaw)];
            const sonataSetIds: string[] = [];
            const sonataSetNames: string[] = [];

            for (const sn of uniqueNames) {
              const matched = sonataByKey.get(normKey(sn));
              if (matched) {
                sonataSetIds.push(matched.id);
                sonataSetNames.push(matched.name);
              } else {
                sonataSetNames.push(sn);
              }
            }

            let mainEchoName: string | undefined;
            let mainEchoId: string | undefined;
            if (
              calcMainEcho &&
              (idx === 0 ||
                (calcSet1 &&
                  uniqueNames.some((n) => normKey(n) === normKey(calcSet1))))
            ) {
              const matchedEcho = echoByKey.get(normKey(calcMainEcho));
              mainEchoId = matchedEcho?.id;
              mainEchoName = matchedEcho?.name ?? calcMainEcho;
            }

            return {
              type: eb.Type ?? (idx === 0 ? 'Best' : 'Alternative'),
              sonataSetIds,
              sonataSetNames,
              ...(mainEchoId ? { mainEchoId } : {}),
              ...(mainEchoName ? { mainEchoName } : {}),
              percentage: eb.Percentage ?? '',
              comment: stripTags(eb.Comment ?? ''),
            };
          });

          const echoStatRecs: CharacterEchoStatRec[] = rawEchoStats.map((es) => {
            const fmtStr = String(es.Format ?? '43311');
            const pattern: '4-3-3-1-1' | '4-4-1-1-1' =
              fmtStr === '44111' ? '4-4-1-1-1' : '4-3-3-1-1';
            const substats = (es.Substats ?? '')
              .split(/>|=/)
              .map((s) => s.trim())
              .filter(Boolean);
            return {
              pattern,
              cost4: es.Echo_1 || es.Slot_4 || 'CRIT Rate / CRIT DMG',
              cost3: [es.Echo_2, es.Echo_3].filter(Boolean).join(' / ') || 'Attribute DMG / ATK%',
              cost1: 'ATK%',
              substatPriority: substats,
              comment: stripTags(es.Comment ?? ''),
            };
          });

          const firstSkillOrder = rawSkillOrders[0];
          const skillPriority: CharacterSkillPriority | null = firstSkillOrder?.Order
            ? {
                order: firstSkillOrder.Order.split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
                comment: stripTags(firstSkillOrder.Comments ?? ''),
              }
            : null;

          const teams: CharacterTeamRec[] = rawTeams.map((t, idx) => ({
            id: `team-${t.ID ?? idx + 1}`,
            name: t.Name ?? `Team ${idx + 1}`,
            slots: [
              { options: resolveTeammateOptions(t.Member_1) },
              { options: resolveTeammateOptions(t.Member_2) },
              { options: resolveTeammateOptions(t.Member_3) },
            ].filter((slot) => slot.options.length > 0),
            comment: stripTags(t.Comments ?? ''),
          }));

          const synergies: CharacterSynergyRec[] = rawSynergies
            .map((sy) => ({
              options: resolveTeammateOptions(sy.Synergy),
              comment: stripTags(sy.Comment ?? ''),
            }))
            .filter((sy) => sy.options.length > 0 || sy.comment);

          const endgameStats = parseEndgameStatsHtml(
            rawEndgame.startsWith('$')
              ? flightRefs.get(rawEndgame) ?? ''
              : rawEndgame
          );
          const rotationSections = parseRotationHtml(rawRotationsHtml);

          cacheBySlug.set(pSlug, {
            source: 'prydwen',
            ...(lastUpdate?.build ? { updatedVersion: String(lastUpdate.build) } : {}),
            ...(updatedAt ? { updatedAt } : {}),
            weapons: weaponRecs,
            echoSets: echoSetRecs,
            echoStats: echoStatRecs,
            endgameStats,
            skillPriority,
            teams,
            synergies,
            rotationSections,
          });
        } catch (err) {
          console.warn(`[sync-builds] Failed ${pSlug}:`, err instanceof Error ? err.message : err);
        }
      })
    );
  }

  const guides: CharacterBuildGuide[] = [];
  for (const { resonator, prydwenSlug } of matchedPairs) {
    const data = cacheBySlug.get(prydwenSlug);
    if (!data) continue;
    guides.push({
      resonatorId: resonator.id,
      slug: resonator.slug,
      resonatorName: resonator.name,
      ...data,
    });
  }

  console.log(`[sync-builds] Parsed ${guides.length} character build & team guides.`);

  // Recompute manifest contentHash consistently across all bundles
  const [
    echoesFull,
    sonatasFull,
    monstersFull,
    itemsFull,
    mapsFull,
    archiveFull,
    iconsFull,
    bannersFull,
    tacetFull,
  ] = await Promise.all([
    readFile(resolve(DATA_DIR, 'echoes.json'), 'utf8'),
    readFile(resolve(DATA_DIR, 'sonata-sets.json'), 'utf8'),
    readFile(resolve(DATA_DIR, 'monsters.json'), 'utf8'),
    readFile(resolve(DATA_DIR, 'items.json'), 'utf8'),
    readFile(resolve(DATA_DIR, 'world-maps.json'), 'utf8'),
    readFile(resolve(DATA_DIR, 'archive.json'), 'utf8'),
    readFile(resolve(DATA_DIR, 'icons.json'), 'utf8'),
    readFile(resolve(DATA_DIR, 'convene-banners.json'), 'utf8').catch(() => '[]'),
    readFile(resolve(DATA_DIR, 'tacet-fields.json'), 'utf8').catch(() => 'null'),
  ]);

  const conveneBannersParsed = JSON.parse(bannersFull) as unknown[];
  const tacetCatalogParsed = JSON.parse(tacetFull) as unknown;

  const contentHash = createHash('sha256')
    .update(
      JSON.stringify({
        resonators,
        weapons,
        echoes: JSON.parse(echoesFull),
        sonataSets: JSON.parse(sonatasFull),
        monsters: JSON.parse(monstersFull),
        items: JSON.parse(itemsFull),
        worldMaps: JSON.parse(mapsFull),
        archive: JSON.parse(archiveFull),
        icons: JSON.parse(iconsFull),
        conveneBanners: conveneBannersParsed,
        characterBuilds: guides,
        tacetCatalog: tacetCatalogParsed,
      })
    )
    .digest('hex')
    .slice(0, 16);

  const nextManifest: ManifestEntry = {
    ...manifest,
    schemaVersion: 9,
    syncedAt: new Date().toISOString(),
    contentHash,
    counts: {
      ...manifest.counts,
      resonators: resonators.length,
      conveneBanners: conveneBannersParsed.length,
      characterBuilds: guides.length,
    },
  };

  await Promise.all([
    writeFile(resolve(DATA_DIR, 'character-builds.json'), JSON.stringify(guides, null, 2)),
    writeFile(resolve(DATA_DIR, 'manifest.json'), JSON.stringify(nextManifest, null, 2)),
  ]);

  console.log(`[sync-builds] Done! schemaVersion=9, contentHash=${contentHash}`);
}

runSync().catch((err) => {
  console.error('[sync-builds] Fatal error:', err);
  process.exit(1);
});

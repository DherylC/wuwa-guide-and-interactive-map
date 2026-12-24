import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import {
  FALLBACK_ARCHIVE,
  FALLBACK_ECHOES,
  FALLBACK_ICONS,
  FALLBACK_ITEMS,
  FALLBACK_MONSTERS,
  FALLBACK_RESONATORS,
  FALLBACK_SONATA_SETS,
  FALLBACK_WEAPONS,
  SOLARIS_MAP_PINS,
} from './fallback-seed.ts';
import { syncTacetCatalog } from './sync-tacet-data.ts';
import { syncWorldMaps } from './sync-world-maps.ts';
import type {
  ArchiveAchievementCategoryBundle,
  ArchiveAchievementItem,
  ArchiveAreaBundle,
  ArchiveData,
  ArchiveDpMatrixBundle,
  ArchiveFotgBuff,
  ArchiveFotgCycleBundle,
  ArchiveLoadingScreen,
  ArchivePhoneChatBundle,
  ArchiveStoryBundle,
  ArchiveToaMonster,
  ArchiveToaSeasonBundle,
  ArchiveWhiwaSeasonBundle,
  AscensionMaterial,
  AscensionStage,
  Attribute,
  DataManifest,
  Echo,
  ForteSkill,
  ForteSkillCategory,
  GameItem,
  IconCatalog,
  InherentSkill,
  Monster,
  MonsterCurveTuple,
  MonsterLevelStats,
  MonsterResistance,
  Rarity,
  ResonanceChain,
  Resonator,
  ResonatorComboInput,
  ResonatorDossierBundle,
  ResonatorGalleryImage,
  ResonatorLevelStats,
  ResonatorSkillBranch,
  ResonatorStatNode,
  ResonatorTag,
  SkillUpgradeCost,
  SonataSet,
  Weapon,
  WeaponLevelStats,
  WeaponType,
  WorldMapConfig,
} from '../src/types/game.ts';

const API_BASE = 'https://api-v2.encore.moe/api';
const RESOURCE_BASE = 'https://api-v2.encore.moe/resource';
const OUT_DIR = resolve(process.cwd(), 'public/data/v1');
const LEVEL_STOPS = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90];
const ALL_ENTITY_LEVELS = Array.from({ length: 90 }, (_, i) => i + 1);
const MONSTER_LEVEL_STOPS = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120];

const args = new Set(process.argv.slice(2));
const includeBeta = !args.has('--release-only');

function withBeta(url: string, beta = includeBeta): string {
  if (!beta) return url;
  if (url.includes('v=Beta')) return url;
  return `${url}${url.includes('?') ? '&' : '?'}v=Beta`;
}

function isPlaceholderName(name: string): boolean {
  const lower = name.trim().toLowerCase();
  return !lower || lower === 'stay tuned' || lower.startsWith('monsterinfo_');
}

interface MergedSummary {
  summary: Record<string, unknown>;
  isBeta: boolean;
  useBeta: boolean;
}

function mergeReleaseAndBetaLists(
  relList: readonly Record<string, unknown>[],
  betaList: readonly Record<string, unknown>[],
  getName: (entry: Record<string, unknown>) => string
): MergedSummary[] {
  const merged = new Map<string, MergedSummary>();

  for (const entry of relList) {
    const id = String(entry.Id ?? '');
    if (!id) continue;
    merged.set(id, { summary: entry, isBeta: false, useBeta: false });
  }

  for (const entry of betaList) {
    const id = String(entry.Id ?? '');
    if (!id) continue;
    const existing = merged.get(id);
    if (!existing) {
      merged.set(id, { summary: entry, isBeta: true, useBeta: true });
      continue;
    }
    if (isPlaceholderName(getName(existing.summary)) && !isPlaceholderName(getName(entry))) {
      merged.set(id, { summary: entry, isBeta: false, useBeta: true });
    }
  }

  return Array.from(merged.values());
}

function assertSafeId(raw: unknown, label: string): string {
  const id = String(raw ?? '').trim();
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    throw new Error(`Unsafe ${label} ID rejected: "${id}"`);
  }
  return id;
}

function safeResolveJsonPath(baseDir: string, id: unknown, label: string): string {
  const safeId = assertSafeId(id, label);
  const resolvedBase = resolve(baseDir);
  const target = resolve(resolvedBase, `${safeId}.json`);
  if (!target.startsWith(`${resolvedBase}${sep}`)) {
    throw new Error(`Path traversal rejected for ${label}: ${target}`);
  }
  return target;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanText(raw: unknown): string {
  if (typeof raw === 'object' && raw !== null && 'Content' in raw) {
    return cleanText((raw as { Content?: unknown }).Content);
  }
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\{Cus:Ipt,[^}]*PC=([^\s}]+)[^}]*\}/gi, '$1')
    .replace(/\{Cus:[^}]*\}/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function cleanRichSkillText(raw: unknown): string {
  if (typeof raw === 'object' && raw !== null && 'Content' in raw) {
    return cleanRichSkillText((raw as { Content?: unknown }).Content);
  }
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\{Cus:Ipt,[^}]*PC=([^\s}]+)[^}]*\}/gi, '$1')
    .replace(/\{Cus:[^}]*\}/gi, '')
    .replace(
      /<span[^>]*class="[^"]*font-whitney[^"]*"[^>]*>(.*?)<\/span>/gi,
      (_, title: string) => `\n\n### ${title.replace(/<[^>]+>/g, '').trim()}\n\n`
    )
    .replace(/<te\b[^>]*>(.*?)<\/te>/gi, (_, term: string) => `{{${term.replace(/<[^>]+>/g, '').trim()}}}`)
    .replace(
      /<span[^>]*color:\s*#ffd12f[^>]*>(.*?)<\/span>/gi,
      (_, kw: string) => {
        const inner = kw.replace(/<[^>]+>/g, '').trim();
        if (!inner || inner.startsWith('{{')) return inner;
        return `**${inner}**`;
      }
    )
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function toWebpUrl(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  let url = raw.trim();
  if (/\.(mp4|webm|mov|avi|mkv|gif|mp3|ogg|wav)$/i.test(url)) return '';

  if (url.startsWith('https://api.encore.moe/')) {
    url = url.replace('https://api.encore.moe/', 'https://api-v2.encore.moe/');
  }

  url = url.replace(/\/UiResources\//g, '/UIResources/');

  if (url.startsWith('/Game/')) {
    const cleaned = url.replace(/\.[^/.]+$/, '');
    url = `${RESOURCE_BASE}/Data${cleaned}.webp`;
  } else if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = `${RESOURCE_BASE}/${url.replace(/^\/+/, '')}`;
  }

  if (/\.(png|jpg|jpeg|tga)$/i.test(url)) {
    url = url.replace(/\.(png|jpg|jpeg|tga)$/i, '.webp');
  }
  return url;
}

function clampRarity(val: unknown, fallback: Rarity = 3): Rarity {
  const n = Number(val ?? fallback);
  if (n >= 5) return 5;
  if (n === 4) return 4;
  if (n === 3) return 3;
  if (n === 2) return 2;
  if (n === 1) return 1;
  return fallback;
}

function normalizeAttribute(name: unknown): Attribute {
  const val = String(name ?? '').toLowerCase();
  if (val.includes('aero') || val.includes('wind')) return 'Aero';
  if (val.includes('electro') || val.includes('thunder')) return 'Electro';
  if (val.includes('fusion') || val.includes('fire')) return 'Fusion';
  if (val.includes('glacio') || val.includes('ice')) return 'Glacio';
  if (val.includes('havoc') || val.includes('dark')) return 'Havoc';
  return 'Spectro';
}

function normalizeWeaponType(name: unknown): WeaponType {
  const val = String(name ?? '').toLowerCase();
  if (val.includes('broadblade') || val.includes('great')) return 'Broadblade';
  if (val.includes('gauntlet')) return 'Gauntlets';
  if (val.includes('pistol') || val.includes('gun')) return 'Pistols';
  if (val.includes('rectifier') || val.includes('magic')) return 'Rectifier';
  return 'Sword';
}

function mapSkillCategory(skillType: unknown): ForteSkillCategory | null {
  const s = String(skillType ?? '').toLowerCase();
  if (s.includes('normal')) return 'Basic Attack';
  if (s.includes('resonance skill')) return 'Resonance Skill';
  if (s.includes('forte')) return 'Forte Circuit';
  if (s.includes('liberation')) return 'Resonance Liberation';
  if (s.includes('intro')) return 'Intro Skill';
  if (s.includes('outro')) return 'Outro Skill';
  if (s.includes('tune break') || s.includes('tune concord')) return 'Tune Break';
  return null;
}

async function fetchJson<T>(url: string, retries = 2, betaOverride = includeBeta): Promise<T> {
  const targetUrl = withBeta(url, betaOverride);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (betaOverride) {
    headers['x-beta'] = 'true';
  }
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(targetUrl, { headers });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${targetUrl}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
      }
    }
  }
  if (betaOverride) {
    return fetchJson<T>(url, 1, false);
  }
  throw lastError;
}

async function mapConcurrent<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, idx: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function runWorker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runWorker());
  await Promise.all(workers);
  return results;
}

function getGrowthAtLevel(
  prop: Record<string, unknown>,
  targetLevel: number,
  fallback: number
): number {
  const growth = Array.isArray(prop.GrowthValues) ? prop.GrowthValues : [];
  let matched: number | null = null;
  for (const rawEntry of growth) {
    const entry = rawEntry as Record<string, unknown>;
    const lvl = Number(entry.level ?? entry.Level ?? -1);
    if (lvl === targetLevel || (targetLevel > 1 && lvl === targetLevel + 0.5)) {
      const val = entry.value ?? entry.Value;
      const parsed = typeof val === 'number' ? val : parseFloat(String(val ?? ''));
      if (Number.isFinite(parsed)) {
        matched = parsed;
      }
    }
  }
  if (matched !== null) return Math.round(matched);
  const base = prop.BaseValue;
  const num = typeof base === 'number' ? base : parseFloat(String(base ?? ''));
  return Number.isFinite(num) ? Math.round(num) : fallback;
}

function getWeaponSubstatAtLevel(prop: Record<string, unknown>, targetLevel: number): string {
  const growth = Array.isArray(prop.GrowthValues) ? prop.GrowthValues : [];
  let matched = '';
  for (const rawEntry of growth) {
    const entry = rawEntry as Record<string, unknown>;
    const lvl = Number(entry.Level ?? entry.level ?? -1);
    if (lvl === targetLevel || (targetLevel > 1 && lvl === targetLevel + 0.5)) {
      matched = String(entry.Value ?? entry.value ?? '');
    }
  }
  if (matched) return matched;
  if (growth.length > 0) {
    const last = growth[growth.length - 1] as Record<string, unknown>;
    return String(last.Value ?? last.value ?? '0%');
  }
  return '0%';
}

function resolveConsumeList(
  rawConsume: unknown,
  itemLookup: Map<string, GameItem>
): { shellCredits: number; materials: AscensionMaterial[] } {
  const items = Array.isArray(rawConsume) ? rawConsume : [];
  let shellCredits = 0;
  const materials: AscensionMaterial[] = [];

  for (const rawMat of items) {
    const m = rawMat as Record<string, unknown>;
    const itemId = String(m.Key ?? '');
    const count = Number(m.Value ?? 0);
    if (!itemId || count <= 0) continue;
    if (itemId === '2') {
      shellCredits += count;
      continue;
    }
    const known = itemLookup.get(itemId);
    materials.push({
      itemId,
      name: known?.name ?? `Material #${itemId}`,
      iconUrl: toWebpUrl(m.Icon) || known?.iconUrl || '',
      rarity: clampRarity(m.QualityId ?? known?.rarity, 2),
      count,
    });
  }

  return { shellCredits, materials };
}

function parseAscensions(
  rawBreaches: unknown,
  itemLookup: Map<string, GameItem>,
  mode: 'character' | 'weapon'
): AscensionStage[] {
  if (!Array.isArray(rawBreaches)) return [];
  return rawBreaches
    .map((raw, idx) => {
      const b = raw as Record<string, unknown>;
      const rank = Number(b.BreachLevel ?? b.Level ?? idx);
      const maxLevel = Number(b.MaxLevel ?? b.LevelLimit ?? 20);
      const { shellCredits: itemCredits, materials } = resolveConsumeList(
        b.Items,
        itemLookup
      );
      const shellCredits =
        itemCredits + (mode === 'weapon' ? Number(b.GoldConsume ?? 0) : 0);
      return { rank, maxLevel, shellCredits, materials };
    })
    .sort((a, b) => a.rank - b.rank);
}

function registerStatIcon(statsMap: Record<string, string>, name: string, rawIcon: unknown) {
  const icon = toWebpUrl(rawIcon);
  if (!name || !icon) return;
  statsMap[name] = icon;
  const lower = name.toLowerCase();
  if (lower === 'hp') statsMap['HP%'] = icon;
  if (lower === 'atk') statsMap['ATK%'] = icon;
  if (lower === 'def') statsMap['DEF%'] = icon;
  if (lower.includes('crit. rate') || lower === 'crit rate') {
    statsMap['Crit. Rate'] = icon;
    statsMap['Crit Rate'] = icon;
  }
  if (lower.includes('crit. dmg') || lower === 'crit dmg') {
    statsMap['Crit. DMG'] = icon;
    statsMap['Crit DMG'] = icon;
  }
  if (lower.includes('energy')) {
    statsMap['Energy Regen'] = icon;
    statsMap['Energy Regen%'] = icon;
  }
  if (lower.includes('healing')) {
    statsMap['Healing Bonus'] = icon;
  }
}

function parseStatNodeFields(title: string, desc: string): { statName: string; statValue: string } {
  const valueMatch = desc.match(/([+-]?\d+(?:\.\d+)?%?)\s*\.?$/);
  const byMatch = desc.match(/^(.*?)\s+increased\s+by\s+([+-]?\d+(?:\.\d+)?%?)/i);
  if (byMatch) {
    return {
      statName: byMatch[1].trim(),
      statValue: byMatch[2].trim(),
    };
  }
  const cleanTitle = title.replace(/[+:]+$/, '').trim() || 'Bonus Stat';
  return {
    statName: cleanTitle,
    statValue: valueMatch ? valueMatch[1].trim() : '',
  };
}

function normalizeCharacter(
  summary: Record<string, unknown>,
  detail: Record<string, unknown>,
  itemLookup: Map<string, GameItem>,
  icons: IconCatalog
): Resonator {
  const id = String(detail.Id ?? summary.Id);
  const rawName = cleanText(detail.Name) || cleanText(summary.Name) || `Resonator ${id}`;
  const slug = slugify(rawName) || id;
  const rarity = Number(detail.QualityId ?? summary.QualityId) === 4 ? 4 : 5;

  const elementObj = summary.Element as Record<string, unknown> | undefined;
  const attribute = normalizeAttribute(detail.ElementName ?? elementObj?.Name);
  const elementIconUrl = toWebpUrl(detail.ElementIcon ?? elementObj?.Icon);
  if (elementIconUrl) icons.attributes[attribute] = elementIconUrl;

  const weaponObj = summary.WeaponType as Record<string, unknown> | undefined;
  const weaponType = normalizeWeaponType(detail.WeaponTypeName ?? weaponObj?.Name);
  const weaponIconUrl = toWebpUrl(detail.WeaponTypeIcon ?? weaponObj?.Icon);
  if (weaponIconUrl) icons.weaponTypes[weaponType] = weaponIconUrl;

  const iconUrl = toWebpUrl(
    detail.RoleHeadIconLarge ?? summary.RoleHeadIcon ?? detail.RoleHeadIcon ?? detail.Icon
  );

  // Ordered carousel gallery matching encore.moe/character/{id}:
  // 0: FormationRoleCard (vertical portrait card), 1: RolePortrait (full body splash), 2+: Outfits
  const galleryImages: ResonatorGalleryImage[] = [];
  const seenGalleryUrls = new Set<string>();
  const pushGallery = (label: string, rawUrl: unknown) => {
    const url = toWebpUrl(rawUrl);
    if (!url || seenGalleryUrls.has(url)) return;
    seenGalleryUrls.add(url);
    galleryImages.push({ label, url });
  };

  pushGallery('Portrait', detail.FormationRoleCard ?? detail.RolePortrait ?? detail.RoleStand ?? iconUrl);
  pushGallery('Full Body', detail.RolePortrait);
  const skinsList = Array.isArray(detail.Skins) ? detail.Skins : [];
  for (const rk of skinsList) {
    const k = rk as Record<string, unknown>;
    const skinLabel = cleanText(k.Name) || 'Outfit';
    pushGallery(
      skinLabel,
      k.FormationRoleCard ?? k.PayShopPreviewRoleTexturePath ?? k.PreviewRoleCard
    );
  }
  if (galleryImages.length === 0 && iconUrl) {
    galleryImages.push({ label: 'Portrait', url: iconUrl });
  }
  const portraitUrl = galleryImages[0]?.url || iconUrl;

  const props = Array.isArray(detail.Properties) ? detail.Properties : [];
  let hpProp: Record<string, unknown> | null = null;
  let atkProp: Record<string, unknown> | null = null;
  let defProp: Record<string, unknown> | null = null;
  let tuneBreakBoost = 0;

  for (const rawProp of props) {
    const prop = rawProp as Record<string, unknown>;
    const name = cleanText(prop.Name);
    registerStatIcon(icons.stats, name, prop.Icon);
    const lower = name.toLowerCase();
    if (lower === 'hp') hpProp = prop;
    else if (lower === 'atk') atkProp = prop;
    else if (lower === 'def') defProp = prop;
    else if (lower.includes('tune break')) {
      tuneBreakBoost = getGrowthAtLevel(prop, 90, 0);
    }
  }

  const levelStats: ResonatorLevelStats[] = ALL_ENTITY_LEVELS.map((level) => ({
    level,
    hp: hpProp ? getGrowthAtLevel(hpProp, level, 10000) : 10000,
    atk: atkProp ? getGrowthAtLevel(atkProp, level, 320) : 320,
    def: defProp ? getGrowthAtLevel(defProp, level, 1100) : 1100,
  }));

  const lv90 = levelStats[levelStats.length - 1];
  const ascensions = parseAscensions(detail.Breaches, itemLookup, 'character');

  // Stat bonus nodes from SkillTree
  const treeMap = (detail.SkillTree ?? {}) as Record<string, Record<string, unknown>>;
  const statNodes: ResonatorStatNode[] = [];
  for (const node of Object.values(treeMap)) {
    const title = cleanText(node.PropertyNodeTitle);
    const desc = cleanText(node.PropertyNodeDescribe);
    if (!title && !desc) continue;
    const { materials } = resolveConsumeList(node.Consume, itemLookup);
    const parsed = parseStatNodeFields(title, desc);
    registerStatIcon(icons.stats, parsed.statName, node.PropertyNodeIcon);
    statNodes.push({
      id: String(node.Id ?? statNodes.length),
      title: title || 'Bonus Stat',
      description: desc,
      statName: parsed.statName,
      statValue: parsed.statValue || undefined,
      iconUrl: toWebpUrl(node.PropertyNodeIcon) || undefined,
      materials,
    });
  }

  // Profile metadata (favorRole + Tags with icons)
  const favor = (detail.favorRole ?? {}) as Record<string, unknown>;
  const tagsRaw = Array.isArray(detail.Tags) ? detail.Tags : [];
  const tags: ResonatorTag[] = tagsRaw
    .map((rawTag): ResonatorTag | null => {
      if (typeof rawTag === 'string') {
        const name = cleanText(rawTag);
        return name ? { name } : null;
      }
      const t = rawTag as Record<string, unknown>;
      const name = cleanText(t.TagName);
      if (!name) return null;
      return {
        name,
        description: cleanText(t.TagDesc) || undefined,
        iconUrl: toWebpUrl(t.TagIcon) || undefined,
        color: typeof t.TagNameColor === 'string' && t.TagNameColor ? t.TagNameColor : undefined,
      };
    })
    .filter((t): t is ResonatorTag => t !== null);

  const profile = {
    birthday: cleanText(favor.Birthday) || undefined,
    country: cleanText(favor.Country) || undefined,
    influence: cleanText(favor.Influence) || undefined,
    tags,
  };

  // Skills & Inherent Skills (ignoring SkillMedia videos/gifs)
  const forteSkills: ForteSkill[] = [];
  const inherentSkills: InherentSkill[] = [];
  const skillsMap = (detail.Skills ?? {}) as Record<string, Record<string, unknown>>;
  for (const rawSkill of Object.values(skillsMap)) {
    const skillType = String(rawSkill.SkillType ?? '');
    const skillId = String(rawSkill.SkillId ?? '');
    const skillName = cleanText(rawSkill.SkillName);
    const description = cleanRichSkillText(rawSkill.SkillDescribe);
    const skillIcon = toWebpUrl(rawSkill.Icon);

    if (skillType.toLowerCase().includes('inherent')) {
      inherentSkills.push({
        id: skillId || slugify(skillName),
        name: skillName || 'Inherent Skill',
        description,
        unlockRank:
          inherentSkills.length === 0 ? 'Rank 2' : inherentSkills.length === 1 ? 'Rank 4' : 'Passive',
        iconUrl: skillIcon || undefined,
      });
      continue;
    }

    const category = mapSkillCategory(skillType);
    if (!category) continue;

    const attrs = Array.isArray(rawSkill.SkillAttributes) ? rawSkill.SkillAttributes : [];
    const multipliers = attrs
      .map((rawAttr) => {
        const attr = rawAttr as Record<string, unknown>;
        const label = cleanText(attr.attributeName);
        const vals = Array.isArray(attr.values)
          ? attr.values.map((v) => String(v))
          : [];
        return { label, values: vals };
      })
      .filter((row) => row.label && row.values.length > 0);

    const consumesRaw = Array.isArray(rawSkill.Consumes) ? rawSkill.Consumes : [];
    const upgradeCosts: SkillUpgradeCost[] = consumesRaw
      .map((c, idx) => {
        const cObj = c as Record<string, unknown>;
        const { shellCredits, materials } = resolveConsumeList(cObj.Consume, itemLookup);
        return {
          level: idx + 2, // Lv.2 through Lv.10
          shellCredits,
          materials,
        };
      })
      .filter((u) => u.materials.length > 0 || u.shellCredits > 0);

    forteSkills.push({
      id: skillId || slugify(skillName),
      name: skillName || category,
      category,
      description,
      iconUrl: skillIcon || undefined,
      multipliers,
      upgradeCosts: upgradeCosts.length > 0 ? upgradeCosts : undefined,
    });
  }

  const chainsRaw = Array.isArray(detail.ResonantChain) ? detail.ResonantChain : [];
  const resonanceChains: ResonanceChain[] = chainsRaw
    .map((rawChain, index) => {
      const chain = rawChain as Record<string, unknown>;
      const seqNum = Number(chain.GroupIndex ?? index + 1);
      const sequence = (seqNum >= 1 && seqNum <= 6 ? seqNum : index + 1) as 1 | 2 | 3 | 4 | 5 | 6;
      return {
        sequence,
        name: cleanText(chain.NodeName) || `Sequence ${sequence}`,
        description: cleanRichSkillText(chain.AttributesDescription),
        iconUrl: toWebpUrl(chain.NodeIcon) || undefined,
      };
    })
    .filter((c) => c.sequence >= 1 && c.sequence <= 6)
    .sort((a, b) => a.sequence - b.sequence);

  return {
    id,
    slug,
    name: rawName,
    title: cleanText(detail.NickName) || undefined,
    rarity,
    attribute,
    weaponType,
    iconUrl,
    portraitUrl,
    galleryImages: galleryImages.length > 0 ? galleryImages : undefined,
    elementIconUrl: elementIconUrl || undefined,
    weaponIconUrl: weaponIconUrl || undefined,
    description: cleanText(detail.Introduction) || cleanText(detail.ObtainedShowDescription) || '',
    profile,
    baseStats: {
      hp: lv90.hp,
      atk: lv90.atk,
      def: lv90.def,
      critRate: 5,
      critDmg: 150,
      energyRegen: 100,
      tuneBreakBoost,
    },
    levelStats,
    ascensions,
    statNodes,
    forteSkills,
    inherentSkills,
    resonanceChains,
  };
}

function normalizeWeapon(
  summary: Record<string, unknown>,
  detail: Record<string, unknown>,
  itemLookup: Map<string, GameItem>,
  icons: IconCatalog
): Weapon {
  const id = String(detail.ItemId ?? summary.Id);
  const name = cleanText(detail.WeaponName) || cleanText(summary.Name) || `Weapon ${id}`;
  const slug = slugify(name) || id;
  const rarity = clampRarity(detail.QualityId ?? summary.QualityId, 3);
  const weaponType = normalizeWeaponType(detail.WeaponTypeName ?? summary.TypeName);
  const weaponIconUrl = toWebpUrl(detail.TypeIcon ?? summary.TypeIcon);
  if (weaponIconUrl) icons.weaponTypes[weaponType] = weaponIconUrl;

  const iconUrl = toWebpUrl(detail.Icon ?? summary.Icon ?? detail.IconMiddle);
  const splashUrl = toWebpUrl(detail.IconBig);

  const props = Array.isArray(detail.Properties) ? detail.Properties : [];
  const p0 = props[0] as Record<string, unknown> | undefined;
  const p1 = props[1] as Record<string, unknown> | undefined;

  if (p0) registerStatIcon(icons.stats, cleanText(p0.Name), p0.Icon);
  const substatName = p1 ? cleanText(p1.Name) || 'Substat' : 'ATK';
  const substatIconUrl = p1 ? toWebpUrl(p1.Icon) : '';
  if (p1) registerStatIcon(icons.stats, substatName, p1.Icon);

  const levelStats: WeaponLevelStats[] = ALL_ENTITY_LEVELS.map((level) => ({
    level,
    baseAtk: p0 ? getGrowthAtLevel(p0, level, 300) : 300,
    substatValue: p1 ? getWeaponSubstatAtLevel(p1, level) : '0%',
  }));

  const lv90 = levelStats[levelStats.length - 1];
  const ascensions = parseAscensions(detail.Breaches, itemLookup, 'weapon');

  const descParams = Array.isArray(detail.DescParams) ? detail.DescParams : [];
  const refinementValues: string[][] = [0, 1, 2, 3, 4].map((rankIdx) =>
    descParams.map((paramObj) => {
      const arr = (paramObj as { ArrayString?: unknown[] }).ArrayString;
      if (Array.isArray(arr) && arr.length > 0) {
        return String(arr[Math.min(rankIdx, arr.length - 1)] ?? '');
      }
      return '';
    })
  );

  return {
    id,
    slug,
    name,
    rarity,
    weaponType,
    iconUrl,
    ...(splashUrl ? { splashUrl } : {}),
    weaponIconUrl: weaponIconUrl || undefined,
    substatIconUrl: substatIconUrl || undefined,
    description: cleanText(detail.BgDescription ?? detail.TypeDescription),
    baseAtk: lv90.baseAtk,
    substatName,
    substatValue: lv90.substatValue,
    levelStats,
    ascensions,
    passiveName: cleanText(detail.ResonName) || 'Weapon Passive',
    passiveDescription: cleanText(detail.Desc),
    refinementValues,
  };
}

function echoRarityToCost(rarityVal: unknown): 1 | 3 | 4 {
  const n = Number(rarityVal ?? 0);
  if (n >= 2) return 4;
  if (n === 1) return 3;
  return 1;
}

function isValidEchoEntry(
  summary: Record<string, unknown>,
  detail: Record<string, unknown> | null
): boolean {
  const id = String(summary.Id ?? '');
  const name = cleanText(summary.Name);
  if (Number(summary.PhantomType ?? 1) !== 1) return false;
  if (id.startsWith('6020') || id.startsWith('6030')) return false;
  if (isPlaceholderName(name)) return false;
  if (detail && detail.Handbook === false) return false;
  return true;
}

function buildEchoTemplate(
  descriptionEx: string,
  rarityValues: string[][]
): string | undefined {
  if (!descriptionEx || rarityValues.length < 5) return undefined;
  const maxRow = rarityValues[4];
  if (!maxRow || maxRow.length === 0) return undefined;

  let template = descriptionEx;
  let searchFrom = 0;
  let matchedCount = 0;

  maxRow.forEach((val, idx) => {
    if (!val) return;
    const pos = template.indexOf(val, searchFrom);
    if (pos >= 0) {
      const token = `{${idx}}`;
      template = template.slice(0, pos) + token + template.slice(pos + val.length);
      searchFrom = pos + token.length;
      matchedCount++;
    }
  });

  return matchedCount > 0 ? template : undefined;
}

function normalizeEchoesAndSonatas(
  echoEntries: Array<{ summary: Record<string, unknown>; detail: Record<string, unknown> | null }>
): {
  echoes: Echo[];
  sonataSets: SonataSet[];
} {
  const sonataMap = new Map<string, SonataSet>();
  const echoes: Echo[] = [];

  for (const { summary: item, detail } of echoEntries) {
    if (!isValidEchoEntry(item, detail)) continue;

    const id = String(item.Id);
    const name = cleanText(item.Name) || `Echo ${id}`;
    const slug = slugify(name) || id;
    const cost = echoRarityToCost(item.Rarity);
    const iconUrl = toWebpUrl(item.Icon ?? item.IconMiddle ?? item.IconSmall);

    const fetterGroups = Array.isArray(item.FetterGroups) ? item.FetterGroups : [];
    const fetterDetails = (detail?.FetterDetails ?? {}) as Record<
      string,
      { EffectDescriptions?: unknown[]; EffectKeys?: unknown[] }
    >;
    const sonataIds: string[] = [];

    for (const rawGroup of fetterGroups) {
      const group = rawGroup as Record<string, unknown>;
      const groupName = cleanText(group.Name);
      if (!groupName) continue;
      const sonataId = slugify(groupName) || String(group.Id);
      sonataIds.push(sonataId);

      const detailEntry = fetterDetails[groupName];
      const existing = sonataMap.get(sonataId);

      if (!existing || (detailEntry && existing.fivePieceEffect.includes('{'))) {
        let twoPieceEffect = '';
        let threePieceEffect = '';
        let fivePieceEffect = '';

        if (detailEntry && Array.isArray(detailEntry.EffectDescriptions)) {
          const keys = Array.isArray(detailEntry.EffectKeys) ? detailEntry.EffectKeys : [];
          detailEntry.EffectDescriptions.forEach((rawDesc, idx) => {
            const key = Number(keys[idx] ?? 0);
            const cleaned = cleanText(rawDesc);
            if (key === 2) twoPieceEffect = cleaned;
            else if (key === 3) {
              threePieceEffect = cleaned;
              fivePieceEffect = `3-Piece: ${cleaned}`;
            } else if (key === 5) fivePieceEffect = cleaned;
            else if (!fivePieceEffect) fivePieceEffect = cleaned;
          });
        } else {
          const fetters = Array.isArray(group.Fetters) ? group.Fetters : [];
          for (const rawFetter of fetters) {
            const f = rawFetter as Record<string, unknown>;
            const key = Number(f.Key ?? 0);
            const effect = cleanText(f.EffectDescription);
            if (key === 2) twoPieceEffect = effect;
            else if (key === 3) {
              threePieceEffect = effect;
              fivePieceEffect = `3-Piece: ${effect}`;
            } else if (key === 5) fivePieceEffect = effect;
          }
        }

        if (!twoPieceEffect && !threePieceEffect && fivePieceEffect) {
          threePieceEffect = fivePieceEffect.replace(/^3-Piece:\s*/i, '');
        }

        sonataMap.set(sonataId, {
          id: sonataId,
          name: groupName,
          iconUrl: toWebpUrl(group.Icon) || undefined,
          twoPieceEffect: twoPieceEffect || 'No 2-piece effect (3-piece Sonata set).',
          ...(threePieceEffect ? { threePieceEffect } : {}),
          fivePieceEffect: fivePieceEffect || 'Enhanced Sonata combat bonus.',
        });
      }
    }

    const skillObj = (detail?.Skill ?? item.Skill ?? {}) as Record<string, unknown>;
    const descEx = cleanText(skillObj.DescriptionEx);
    const simpleDesc = cleanText(skillObj.SimplyDescription);
    const skillDescription = descEx || simpleDesc || cleanText(item.Attributes) || 'Activate Echo skill in combat.';

    const rawLevelArr = Array.isArray(skillObj.LevelDescStrArray)
      ? skillObj.LevelDescStrArray
      : [];
    const skillRarityValues = rawLevelArr
      .map((entry) => {
        const arr = (entry as { ArrayString?: unknown[] }).ArrayString;
        return Array.isArray(arr) ? arr.map((v) => String(v)) : [];
      })
      .filter((row) => row.length > 0);

    const skillTemplate = buildEchoTemplate(descEx, skillRarityValues);
    const cd =
      typeof skillObj.SkillCD === 'number' && skillObj.SkillCD > 0 ? skillObj.SkillCD : undefined;

    echoes.push({
      id,
      slug,
      name,
      cost,
      rarityMax: 5,
      iconUrl,
      sonataIds: Array.from(new Set(sonataIds)),
      skillDescription,
      skillTemplate,
      skillRarityValues: skillRarityValues.length > 0 ? skillRarityValues : undefined,
      cooldownSeconds: cd,
    });
  }

  return {
    echoes,
    sonataSets: Array.from(sonataMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
  };
}

function normalizeMonsterDetail(
  summary: Record<string, unknown>,
  detail: Record<string, unknown> | null
): Monster | null {
  const id = String(summary.Id ?? '');
  const name = cleanText(detail?.Name ?? summary.Name);
  if (!id || isPlaceholderName(name)) return null;

  const elemObj = (summary.Element ?? {}) as Record<string, unknown>;
  const props = (detail?.Properties ?? {}) as Record<string, Record<string, unknown>>;
  const growth = (detail?.GrowthRates ?? {}) as Record<string, Record<string, unknown>>;

  const baseHp = Number(props.LifeMax?.Value ?? 0);
  const baseAtk = Number(props.Atk?.Value ?? 0);
  const baseDef = Number(props.Def?.Value ?? 0);
  const baseHardness = Number(props.HardnessMax?.Value ?? 0);
  const baseRage = Number(props.RageMax?.Value ?? 0);

  const computeStatsAt = (level: number) => {
    const g = growth[String(level)] ?? {};
    const hpRatio = Number(g.LifeMaxRatio ?? 10000);
    const atkRatio = Number(g.AtkRatio ?? 10000);
    const defRatio = Number(g.DefRatio ?? 10000);
    const hardRatio = Number(g.HardnessMaxRatio ?? 10000);
    const rageRatio = Number(g.RageMaxRatio ?? 10000);
    return {
      hp: Math.round((baseHp * hpRatio) / 10000),
      atk: Math.round((baseAtk * atkRatio) / 10000),
      def: Math.round((baseDef * defRatio) / 10000),
      hardness: Math.round((baseHardness * hardRatio) / 10000),
      rage: Math.round((baseRage * rageRatio) / 10000),
    };
  };

  const levelStats: MonsterLevelStats[] = MONSTER_LEVEL_STOPS.map((level) => ({
    level,
    ...computeStatsAt(level),
  }));

  const levelCurve: MonsterCurveTuple[] = Array.from({ length: 120 }, (_, i) => {
    const s = computeStatsAt(i + 1);
    return [s.hp, s.atk, s.def, s.hardness, s.rage];
  });

  const resKeys = [
    'DamageResistancePhys',
    'DamageResistanceElement1',
    'DamageResistanceElement2',
    'DamageResistanceElement3',
    'DamageResistanceElement4',
    'DamageResistanceElement5',
    'DamageResistanceElement6',
  ];

  const resistances: MonsterResistance[] = [];
  for (const k of resKeys) {
    const entry = props[k];
    if (!entry) continue;
    const valRaw = Number(entry.Value ?? 1000);
    resistances.push({
      name: cleanText(entry.Name) || k,
      valuePercent: Math.round((valRaw / 100) * 10) / 10,
      iconUrl: toWebpUrl(entry.Icon) || undefined,
    });
  }

  return {
    id,
    slug: slugify(name) || id,
    name,
    rarityLabel: cleanText(detail?.Rarity ?? summary.Rarity) || 'Standard Class',
    rarityId: Number(detail?.RarityId ?? summary.RarityId ?? 1),
    elementName: cleanText(elemObj.Name) || 'Physical',
    elementIconUrl: toWebpUrl(elemObj.Icon) || undefined,
    iconUrl: toWebpUrl(detail?.Icon ?? summary.Icon),
    description:
      cleanText(detail?.DiscoveredDes) || cleanText(detail?.UndiscoveredDes) || undefined,
    resistances,
    levelStats,
    levelCurve,
  };
}

function normalizeItems(rawList: Record<string, unknown>[]): GameItem[] {
  return rawList
    .map((item) => {
      const id = String(item.Id ?? '');
      const name = cleanText(item.Name);
      if (!id || isPlaceholderName(name)) return null;
      return {
        id,
        slug: slugify(name) || id,
        name,
        rarity: clampRarity(item.QualityId, 1),
        typeId: Number(item.TypeId ?? 0),
        typeName: cleanText(item.TypeName) || 'Material',
        iconUrl: toWebpUrl(item.Icon),
      } satisfies GameItem;
    })
    .filter((i): i is GameItem => i !== null);
}

async function fetchArchiveTopics(
  routes: Set<string>,
  itemLookup: Map<string, GameItem>,
  outDir: string
): Promise<ArchiveData> {
  const archive: ArchiveData = structuredClone(FALLBACK_ARCHIVE);
  const archiveDir = resolve(outDir, 'archive');
  await Promise.all([
    mkdir(resolve(archiveDir, 'achievements'), { recursive: true }),
    mkdir(resolve(archiveDir, 'toa'), { recursive: true }),
    mkdir(resolve(archiveDir, 'whiwa'), { recursive: true }),
    mkdir(resolve(archiveDir, 'dpmatrix'), { recursive: true }),
    mkdir(resolve(archiveDir, 'fotg'), { recursive: true }),
    mkdir(resolve(archiveDir, 'areas'), { recursive: true }),
    mkdir(resolve(archiveDir, 'stories'), { recursive: true }),
    mkdir(resolve(archiveDir, 'phone'), { recursive: true }),
  ]);

  const safeGet = async <T>(route: string, path: string): Promise<T | null> => {
    if (!routes.has(route)) return null;
    try {
      return await fetchJson<T>(`${API_BASE}/en/${path}`);
    } catch {
      return null;
    }
  };

  const safeGetRelease = async <T>(route: string, path: string): Promise<T | null> => {
    if (!includeBeta || !routes.has(route)) return null;
    try {
      return await fetchJson<T>(`${API_BASE}/en/${path}`, 1, false);
    } catch {
      return null;
    }
  };

  const [
    namecardRes,
    relNamecardRes,
    titleRes,
    relTitleRes,
    termRes,
    relTermRes,
    storyRes,
    achRes,
    infoRes,
    relInfoRes,
    toaRes,
    relToaRes,
    whiwaRes,
    relWhiwaRes,
    fotgRes,
    relFotgRes,
    dpmRes,
    relDpmRes,
    betaAreaRes,
    relAreaRes,
    phoneRes,
    relPhoneRes,
  ] = await Promise.all([
    safeGet<{ namecardList?: Record<string, unknown>[] }>('namecard', 'namecard'),
    safeGetRelease<{ namecardList?: Record<string, unknown>[] }>('namecard', 'namecard'),
    safeGet<{ titleList?: Record<string, unknown>[] }>('title', 'title'),
    safeGetRelease<{ titleList?: Record<string, unknown>[] }>('title', 'title'),
    safeGet<{ termList?: Record<string, unknown>[] }>('term', 'term'),
    safeGetRelease<{ termList?: Record<string, unknown>[] }>('term', 'term'),
    safeGet<{ storyTypes?: Record<string, unknown>[] }>('story', 'story'),
    safeGet<{ achievementList?: Record<string, unknown>[] }>('achievement', 'achievement'),
    safeGet<{ infoList?: Record<string, unknown>[] }>('info', 'info'),
    safeGetRelease<{ infoList?: Record<string, unknown>[] }>('info', 'info'),
    safeGet<{ seasons?: Record<string, unknown>[] }>('toa', 'toa'),
    safeGetRelease<{ seasons?: Record<string, unknown>[] }>('toa', 'toa'),
    safeGet<Record<string, unknown>[]>('whiwa', 'whiwa'),
    safeGetRelease<Record<string, unknown>[]>('whiwa', 'whiwa'),
    safeGet<Record<string, unknown>[]>('fotg', 'fotg'),
    safeGetRelease<Record<string, unknown>[]>('fotg', 'fotg'),
    safeGet<Record<string, unknown>[]>('dpmatrix', 'dpmatrix'),
    safeGetRelease<Record<string, unknown>[]>('dpmatrix', 'dpmatrix'),
    safeGet<Record<string, unknown>[]>('arearp', 'arearp'),
    safeGetRelease<Record<string, unknown>[]>('arearp', 'arearp'),
    safeGet<Record<string, unknown>[]>('phone', 'phone'),
    safeGetRelease<Record<string, unknown>[]>('phone', 'phone'),
  ]);

  const toRelIdSet = (list: Record<string, unknown>[] | undefined, key = 'Id') =>
    list ? new Set(list.map((x) => String(x[key] ?? ''))) : null;

  const relNamecardIds = toRelIdSet(relNamecardRes?.namecardList);
  const relTitleIds = toRelIdSet(relTitleRes?.titleList);
  const relTermIds = toRelIdSet(relTermRes?.termList);
  const relInfoIds = toRelIdSet(relInfoRes?.infoList);
  const relToaIds = toRelIdSet(relToaRes?.seasons, 'id');
  const relWhiwaIds = toRelIdSet(relWhiwaRes ?? undefined, 'Season');
  const relFotgIds = toRelIdSet(relFotgRes ?? undefined);
  const relDpmIds = toRelIdSet(relDpmRes ?? undefined, 'Season');
  const relPhoneIds = toRelIdSet(relPhoneRes ?? undefined);

  if (namecardRes?.namecardList) {
    archive.namecards = namecardRes.namecardList.map((n) => {
      const id = String(n.Id ?? '');
      return {
        id,
        name: cleanText(n.Name) || cleanText(n.Title) || `Namecard #${id}`,
        iconUrl: toWebpUrl(n.Icon ?? n.IconMiddle),
        cardUrl: toWebpUrl(n.CardPath),
        ...(relNamecardIds && !relNamecardIds.has(id) ? { isBeta: true } : {}),
      };
    });
  }

  if (titleRes?.titleList) {
    archive.titles = titleRes.titleList.map((t) => {
      const id = String(t.Id ?? '');
      return {
        id,
        name: cleanText(t.TitleName) || `Title #${id}`,
        bgIconUrl: toWebpUrl(t.TitleBgIcon) || undefined,
        quality: Number(t.TitleQuality ?? 0),
        ...(relTitleIds && !relTitleIds.has(id) ? { isBeta: true } : {}),
      };
    });
  }

  if (termRes?.termList) {
    // The list endpoint truncates TermDesc (often mid HTML tag); the detail
    // endpoint carries the complete description, so hydrate every term.
    const listedTerms = termRes.termList.map((t) => ({
      source: t,
      id: String(t.Id ?? ''),
    }));
    const detailedTerms = await mapConcurrent(listedTerms, 8, async ({ id, source }) => {
      if (!id) return null;
      try {
        return await fetchJson<Record<string, unknown>>(`${API_BASE}/en/term/${id}`);
      } catch {
        return null;
      }
    });

    archive.terms = listedTerms
      .map(({ source, id }, idx) => {
        const detail = detailedTerms[idx];
        return {
          id,
          title: cleanText(detail?.TermTitle ?? source.TermTitle) || cleanText(source.TermName),
          description: cleanRichSkillText(detail?.TermDesc ?? source.TermDesc),
          ...(relTermIds && !relTermIds.has(id) ? { isBeta: true } : {}),
        };
      })
      .filter((t) => t.title);
  }

  const allStoryIds: string[] = [];
  if (storyRes?.storyTypes) {
    archive.stories = storyRes.storyTypes.map((st) => {
      const groupsRaw = Array.isArray(st.Stories) ? st.Stories : [];
      let total = 0;
      const groups = groupsRaw.map((g) => {
        const grp = g as Record<string, unknown>;
        const listRaw = Array.isArray(grp.Stories) ? grp.Stories : [];
        total += listRaw.length;
        return {
          name: cleanText(grp.Group) || 'Chapter',
          stories: listRaw.map((s) => {
            const stItem = s as Record<string, unknown>;
            const sid = String(stItem.Id ?? '');
            if (sid) allStoryIds.push(sid);
            return {
              id: sid,
              name: cleanText(stItem.Name) || 'Quest',
            };
          }),
        };
      });
      return {
        typeId: String(st.TypeId ?? ''),
        typeName: cleanText(st.TypeDescription) || 'Stories',
        count: total,
        groups,
      };
    });
  }

  // Achievements: build full per-category detail files with rewards & counts
  if (achRes?.achievementList) {
    archive.achievements = [];
    for (const a of achRes.achievementList) {
      const catId = String(a.Id ?? '');
      const catName = cleanText(a.Name) || 'Category';
      const catIcon = toWebpUrl(a.SpritePath) || undefined;
      const rawGroups = Array.isArray(a.Groups) ? a.Groups : [];

      let catAchCount = 0;
      const detailGroups: ArchiveAchievementCategoryBundle['groups'] = [];
      const summaryGroups: ArchiveData['achievements'][number]['groups'] = [];

      for (const g of rawGroups) {
        const grp = g as Record<string, unknown>;
        const grpId = String(grp.Id ?? '');
        const grpName = cleanText(grp.Name) || 'Group';
        const grpIcon = toWebpUrl(grp.SmallIcon ?? grp.Icon) || undefined;
        const rawAchs = Array.isArray(grp.Achievements) ? grp.Achievements : [];

        const achievements: ArchiveAchievementItem[] = rawAchs.map((rawAch) => {
          const ach = rawAch as Record<string, unknown>;
          const { shellCredits, materials } = resolveConsumeList(ach.Drop, itemLookup);
          if (shellCredits > 0) {
            const shell = itemLookup.get('2');
            materials.unshift({
              itemId: '2',
              name: shell?.name ?? 'Shell Credit',
              iconUrl: shell?.iconUrl ?? '',
              rarity: 3,
              count: shellCredits,
            });
          }
          return {
            id: String(ach.Id ?? ''),
            groupId: grpId,
            level: Number(ach.Level ?? 1),
            name: cleanText(ach.Name) || 'Achievement',
            desc: cleanText(ach.Desc),
            hidden: Boolean(ach.Hidden),
            rewards: materials,
          };
        });

        catAchCount += achievements.length;
        detailGroups.push({ id: grpId, name: grpName, iconUrl: grpIcon, achievements });
        summaryGroups.push({
          id: grpId,
          name: grpName,
          iconUrl: grpIcon,
          achievementCount: achievements.length,
        });
      }

      archive.achievements.push({
        id: catId,
        name: catName,
        iconUrl: catIcon,
        achievementCount: catAchCount,
        groups: summaryGroups,
      });

      const catBundle: ArchiveAchievementCategoryBundle = {
        id: catId,
        name: catName,
        iconUrl: catIcon,
        groups: detailGroups,
      };
      await writeFile(safeResolveJsonPath(resolve(archiveDir, 'achievements'), catId, 'achievement-category'), JSON.stringify(catBundle));
    }
  }

  if (infoRes?.infoList) {
    archive.infoEntries = infoRes.infoList
      .map((entry) => {
        const id = String(entry.Id ?? '');
        const pics = Array.isArray(entry.Picture)
          ? entry.Picture.map((p) => toWebpUrl(p)).filter(Boolean)
          : [];
        return {
          id,
          title: cleanText(entry.Title),
          text: cleanText(entry.Text),
          ...(pics.length > 0 ? { pictures: pics } : {}),
          ...(relInfoIds && !relInfoIds.has(id) ? { isBeta: true } : {}),
        };
      })
      .filter((e) => e.title);
  }

  // Loading Screens (outside /api/en routes list)
  try {
    const [loadingResp, relLoadingResp] = await Promise.all([
      fetchJson<{ loadingList?: Record<string, unknown>[] }>(`${API_BASE}/en/loading`, 1),
      includeBeta
        ? fetchJson<{ loadingList?: Record<string, unknown>[] }>(
            `${API_BASE}/en/loading`,
            1,
            false
          ).catch(() => ({ loadingList: [] }))
        : Promise.resolve(null),
    ]);
    const relLoadingIds = relLoadingResp
      ? new Set((relLoadingResp.loadingList ?? []).map((x) => String(x.Id ?? '')))
      : null;
    const loadingList = loadingResp.loadingList ?? [];
    if (loadingList.length > 0) {
      console.log(`[sync-encore] Syncing ${loadingList.length} Loading Screens...`);
      const screenDetails = await mapConcurrent(loadingList, 16, async (row) => {
        const id = String(row.Id ?? '');
        const isBetaFlag = relLoadingIds ? !relLoadingIds.has(id) : false;
        const fallbackTitle = cleanText(row.FirstTitle) || `Loading Screen #${id}`;
        const imageUrl = toWebpUrl(row.Image ?? row.ImageM ?? row.ImageF);
        try {
          const det = await fetchJson<Record<string, unknown>>(`${API_BASE}/en/loading/${id}`, 1);
          const rawTips = Array.isArray(det.Tips) ? det.Tips : [];
          const tips = rawTips
            .map((rt) => {
              const t = rt as Record<string, unknown>;
              return {
                title: cleanText(t.Title),
                text: cleanText(t.TipsText),
              };
            })
            .filter((t) => t.title || t.text);
          return {
            id,
            imageUrl: toWebpUrl(det.Image ?? det.ImageM ?? det.ImageF) || imageUrl,
            title: tips[0]?.title || fallbackTitle,
            description: tips[0]?.text || '',
            tips,
            ...(isBetaFlag ? { isBeta: true } : {}),
          } satisfies ArchiveLoadingScreen;
        } catch {
          return {
            id,
            imageUrl,
            title: fallbackTitle,
            description: '',
            tips: [],
            ...(isBetaFlag ? { isBeta: true } : {}),
          } satisfies ArchiveLoadingScreen;
        }
      });

      const validScreens = screenDetails.filter((s) => s.imageUrl);
      archive.loadingScreenCount = validScreens.length;
      archive.releaseLoadingScreenCount = validScreens.filter((s) => !s.isBeta).length;
      await writeFile(resolve(archiveDir, 'loading-screens.json'), JSON.stringify(validScreens));
    }
  } catch {
    // Ignore optional loading screen miss
  }

  // Tower of Adversity season details
  if (toaRes?.seasons) {
    archive.endgame.toaSeasons = toaRes.seasons.map((s) => {
      const id = String(s.id ?? '');
      return {
        id,
        name: cleanText(s.name) || `Season ${id}`,
        areas: Number(s.areas ?? 0),
        ...(relToaIds && !relToaIds.has(id) ? { isBeta: true } : {}),
      };
    });

    console.log(`[sync-encore] Syncing ${archive.endgame.toaSeasons.length} ToA season bundles...`);
    await mapConcurrent(archive.endgame.toaSeasons, 10, async (s) => {
      try {
        const safeSeasonId = assertSafeId(s.id, 'toa-season');
        const raw = await fetchJson<Record<string, unknown>>(`${API_BASE}/en/toa/${encodeURIComponent(safeSeasonId)}`, 1);
        const seasonMap = (raw[s.id] ?? raw) as Record<string, unknown>;
        const areas: ArchiveToaSeasonBundle['areas'] = [];

        for (const [areaNumStr, areaObj] of Object.entries(seasonMap)) {
          const areaNum = Number(areaNumStr);
          if (!Number.isFinite(areaNum) || typeof areaObj !== 'object' || areaObj === null) continue;
          const floors: ArchiveToaSeasonBundle['areas'][number]['floors'] = [];
          let areaName = `Zone ${areaNum}`;

          for (const floorObj of Object.values(areaObj as Record<string, unknown>)) {
            if (typeof floorObj !== 'object' || floorObj === null) continue;
            for (const diffArr of Object.values(floorObj as Record<string, unknown>)) {
              if (!Array.isArray(diffArr)) continue;
              for (const rawFloor of diffArr) {
                const fl = rawFloor as Record<string, unknown>;
                if (typeof fl.areaName === 'string' && fl.areaName) areaName = cleanText(fl.areaName);
                const rawBuffs = Array.isArray(fl.buffs) ? fl.buffs : [];
                const rawTargets = Array.isArray(fl.targets) ? fl.targets : [];
                const rawMonsters = Array.isArray(fl.monsters) ? fl.monsters : [];

                const monsters: ArchiveToaMonster[] = rawMonsters.map((rm) => {
                  const m = rm as Record<string, unknown>;
                  const rarityObj = (m.rarity ?? {}) as Record<string, unknown>;
                  const elems = Array.isArray(m.elements) ? m.elements : [];
                  const props = Array.isArray(m.whiteGreenProps) ? m.whiteGreenProps : [];
                  const getProp = (k: string) => {
                    const found = props.find((p) => (p as Record<string, unknown>).key === k) as
                      | Record<string, unknown>
                      | undefined;
                    return found ? Number(found.value ?? 0) : undefined;
                  };
                  return {
                    id: String(m.id ?? ''),
                    name: cleanText(m.name) || 'Enemy',
                    iconUrl: toWebpUrl(m.icon),
                    rarityDesc: cleanText(rarityObj.desc) || '',
                    attributes: elems.map((el) => {
                      const eObj = el as Record<string, unknown>;
                      return {
                        name: cleanText(eObj.name) || 'Physical',
                        iconUrl: toWebpUrl(eObj.icon) || undefined,
                      };
                    }),
                    level: getProp('Lv'),
                    hp: getProp('LifeMax'),
                    atk: getProp('Atk'),
                    def: getProp('Def'),
                  };
                });

                floors.push({
                  floor: Number(fl.floor ?? floors.length + 1),
                  cost: Number(fl.cost ?? 0),
                  difficulty: Number(fl.difficulty ?? 0),
                  buffs: rawBuffs
                    .map((rb) => {
                      const b = rb as Record<string, unknown>;
                      return {
                        desc: cleanText(b.desc),
                        iconUrl: toWebpUrl(b.icon) || undefined,
                      };
                    })
                    .filter((b) => b.desc),
                  targets: rawTargets.map((rt) => {
                    const t = rt as Record<string, unknown>;
                    return {
                      score: Number(t.score ?? 0),
                      desc: cleanText(t.desc),
                    };
                  }),
                  monsters,
                });
              }
            }
          }

          floors.sort((a, b) => a.floor - b.floor || a.difficulty - b.difficulty);
          if (floors.length > 0) {
            areas.push({ areaNum, areaName, floors });
          }
        }

        areas.sort((a, b) => a.areaNum - b.areaNum);
        const bundle: ArchiveToaSeasonBundle = { id: s.id, name: s.name, areas };
        await writeFile(safeResolveJsonPath(resolve(archiveDir, 'toa'), s.id, 'toa-season'), JSON.stringify(bundle));
      } catch {
        // Ignore single season failure
      }
    });
  }

  // Whimpering Wastes season details
  if (Array.isArray(whiwaRes)) {
    archive.endgame.whiwaSeasons = whiwaRes.map((w) => {
      const season = Number(w.Season ?? 0);
      return {
        season,
        name: cleanText(w.Name) || `Season ${season}`,
        ...(relWhiwaIds && !relWhiwaIds.has(String(w.Season ?? '')) ? { isBeta: true } : {}),
      };
    });

    console.log(`[sync-encore] Syncing ${archive.endgame.whiwaSeasons.length} WhiWa bundles...`);
    await mapConcurrent(archive.endgame.whiwaSeasons, 10, async (w) => {
      try {
        const raw = await fetchJson<Record<string, unknown>>(`${API_BASE}/en/whiwa/${w.season}`, 1);
        const rawStageGroups = Array.isArray(raw.stageGroups) ? raw.stageGroups : [];
        const rawBuffItems = Array.isArray(raw.buffItems) ? raw.buffItems : [];
        const rawLevels = Array.isArray(raw.levels) ? raw.levels : [];

        const bundle: ArchiveWhiwaSeasonBundle = {
          season: Number(raw.season ?? w.season),
          name: cleanText(raw.name) || w.name,
          stageGroups: rawStageGroups.map((sg) => {
            const o = sg as Record<string, unknown>;
            return { id: Number(o.id ?? 0), name: cleanText(o.name) || 'Stage Group' };
          }),
          buffItems: rawBuffItems.map((bi) => {
            const o = bi as Record<string, unknown>;
            const itemObj = (o.item ?? {}) as Record<string, unknown>;
            const itemId = String(o.itemId ?? o.id ?? '');
            const known = itemLookup.get(itemId);
            return {
              id: String(o.id ?? itemId),
              itemId,
              name: cleanText(itemObj.name) || known?.name || `Token #${itemId}`,
              iconUrl: toWebpUrl(itemObj.icon ?? itemObj.iconMiddle) || known?.iconUrl || '',
              rarity: clampRarity(itemObj.qualityId ?? known?.rarity, 4),
              desc: known?.description,
            };
          }),
          levels: rawLevels.map((lv) => {
            const l = lv as Record<string, unknown>;
            const rawStages = Array.isArray(l.stages) ? l.stages : [];
            return {
              id: Number(l.id ?? 0),
              title: cleanText(l.title) || 'Stage',
              desc: cleanText(l.desc),
              endless: Boolean(l.endLess),
              passScore: Number(l.passScore ?? 0),
              targetScores: Array.isArray(l.targetScore) ? l.targetScore.map(Number) : [],
              scoreStages: Array.isArray(l.scoreStage) ? l.scoreStage.map(String) : [],
              stages: rawStages.map((st) => {
                const sObj = st as Record<string, unknown>;
                const rawM = Array.isArray(sObj.monsters) ? sObj.monsters : [];
                return {
                  instId: Number(sObj.instId ?? 0),
                  dungeonDesc: cleanText(sObj.dungeonDesc),
                  monsters: rawM.map((rm) => {
                    const m = rm as Record<string, unknown>;
                    const elemObj = (m.element ?? {}) as Record<string, unknown>;
                    return {
                      id: String(m.id ?? ''),
                      name: cleanText(m.name) || 'Enemy',
                      iconUrl: toWebpUrl(m.icon),
                      attributeName: cleanText(elemObj.name) || 'Physical',
                      attributeIconUrl: toWebpUrl(elemObj.icon) || undefined,
                    };
                  }),
                };
              }),
            };
          }),
        };

        await writeFile(resolve(archiveDir, 'whiwa', `${w.season}.json`), JSON.stringify(bundle));
      } catch {
        // Ignore single WhiWa miss
      }
    });
  }

  // Fantasies of the Thousand Gateways cycles + Buff Pool
  if (Array.isArray(fotgRes)) {
    archive.endgame.fotgCycles = fotgRes.map((f) => {
      const id = String(f.Id ?? '');
      return {
        id,
        start: String(f.start ?? ''),
        finish: String(f.finish ?? ''),
        current: Boolean(f.current),
        ...(relFotgIds && !relFotgIds.has(id) ? { isBeta: true } : {}),
      };
    });

    console.log(`[sync-encore] Syncing ${archive.endgame.fotgCycles.length} FoTG cycle bundles...`);
    await mapConcurrent(archive.endgame.fotgCycles, 12, async (f) => {
      try {
        const safeFotgId = assertSafeId(f.id, 'fotg-cycle');
        const raw = await fetchJson<Record<string, unknown>>(`${API_BASE}/en/fotg/${encodeURIComponent(safeFotgId)}`, 1);
        const recMap = (raw.RecommendedRole ?? {}) as Record<string, Record<string, unknown>>;
        const featuredRoles: ArchiveFotgCycleBundle['featuredRoles'] = Object.entries(recMap).map(
          ([roleId, r]) => ({
            id: roleId,
            name: cleanText(r.Name) || `Resonator #${roleId}`,
            rarity: clampRarity(r.QualityId, 5),
            iconUrl: toWebpUrl(r.RoleHeadIcon),
            attributeIconUrl:
              toWebpUrl((r.Element as Record<string, unknown> | undefined)?.Icon) || undefined,
          })
        );
        const bundle: ArchiveFotgCycleBundle = {
          id: f.id,
          cycleName: cleanText(raw.CycleName) || `Week #${f.id}`,
          start: f.start || undefined,
          finish: f.finish || undefined,
          scoreRate: typeof raw.ScoreRate === 'number' ? raw.ScoreRate : undefined,
          baseScore: typeof raw.BaseScore === 'number' ? raw.BaseScore : undefined,
          maxScore: typeof raw.MaxScore === 'number' ? raw.MaxScore : undefined,
          buffDesc: cleanText(raw.BuffDesc) || undefined,
          buffIconUrl: toWebpUrl(raw.BuffIcon) || undefined,
          bgUrl: toWebpUrl(raw.ViewBackground) || undefined,
          featuredRoles,
        };
        await writeFile(safeResolveJsonPath(resolve(archiveDir, 'fotg'), f.id, 'fotg-cycle'), JSON.stringify(bundle));
      } catch {
        // Ignore single cycle miss
      }
    });

    const buffPoolRaw = await safeGet<Record<string, unknown>[]>('fotg', 'fotg/buffpool');
    if (Array.isArray(buffPoolRaw)) {
      const buffs: ArchiveFotgBuff[] = buffPoolRaw
        .map((b) => ({
          id: String(b.Id ?? ''),
          name: cleanText(b.BuffName) || `Dreamscape Buff #${String(b.Id ?? '')}`,
          quality: clampRarity(b.Quality, 3),
          iconUrl: toWebpUrl(b.BuffIcon) || undefined,
          desc: cleanText(b.BuffDesc) || cleanText(b.BuffDescSimple),
          buffType: Number(b.BuffType ?? 0),
        }))
        .filter((b) => b.name && b.desc);
      archive.fotgBuffCount = buffs.length;
      await writeFile(resolve(archiveDir, 'fotg-buffpool.json'), JSON.stringify(buffs));
    }
  }

  // DP Matrix cycles
  if (Array.isArray(dpmRes)) {
    archive.endgame.dpMatrixCycles = dpmRes.map((d) => {
      const season = Number(d.Season ?? 0);
      return {
        season,
        name: cleanText(d.Name) || `Cycle ${season}`,
        levelNames: Array.isArray(d.LevelNames) ? d.LevelNames.map(String) : [],
        ...(relDpmIds && !relDpmIds.has(String(d.Season ?? '')) ? { isBeta: true } : {}),
      };
    });

    console.log(`[sync-encore] Syncing ${archive.endgame.dpMatrixCycles.length} DP Matrix bundles...`);
    await mapConcurrent(archive.endgame.dpMatrixCycles, 8, async (d) => {
      try {
        const raw = await fetchJson<Record<string, unknown>>(`${API_BASE}/en/dpmatrix/${d.season}`, 1);
        const rawLevels = Array.isArray(raw.Levels) ? raw.Levels : [];
        const rawRoles = Array.isArray(raw.Roles) ? raw.Roles : [];
        const bundle: ArchiveDpMatrixBundle = {
          season: Number(raw.Season ?? d.season),
          name: cleanText(raw.Name) || d.name,
          seasonName: cleanText(raw.SeasonName) || 'DP Matrix',
          endVersion: String(raw.EndVersion ?? ''),
          levels: rawLevels.map((lv) => {
            const l = lv as Record<string, unknown>;
            const rawBuffs = Array.isArray(l.NewTowerBuffs) ? l.NewTowerBuffs : [];
            const rawWaves = Array.isArray(l.Waves) ? l.Waves : [];
            return {
              id: Number(l.Id ?? 0),
              name: cleanText(l.Name) || 'Stage',
              teamLimit: Number(l.TeamLimit ?? 3),
              buffs: rawBuffs.map((rb) => {
                const b = rb as Record<string, unknown>;
                return {
                  id: String(b.Id ?? ''),
                  name: cleanText(b.Name) || 'Enhancement',
                  desc: cleanText(b.Desc),
                  iconUrl: toWebpUrl(b.Icon) || undefined,
                };
              }),
              waves: rawWaves.map((rw) => {
                const w = rw as Record<string, unknown>;
                return {
                  round: Number(w.Round ?? 1),
                  wave: Number(w.Wave ?? 1),
                  monsterLevel: Number(w.MonsterLevel ?? 90),
                  monsterId: String(w.MonsterId ?? ''),
                  iconUrl: toWebpUrl(w.Icon) || undefined,
                  killScore: Number(w.KillScore ?? 0),
                };
              }),
            };
          }),
          roles: rawRoles.map((rr) => {
            const r = rr as Record<string, unknown>;
            const info = (r.RoleInfo ?? {}) as Record<string, unknown>;
            const enh = Array.isArray(r.EnhanceSkillDesc) ? cleanText(r.EnhanceSkillDesc[0]) : '';
            return {
              id: String(r.Id ?? ''),
              name: cleanText(info.Name) || `Resonator #${String(r.Id ?? '')}`,
              rarity: clampRarity(info.QualityId, 5),
              iconUrl: toWebpUrl(info.RoleHeadIconLarge ?? info.RoleHeadIcon),
              enhanceDesc: enh || undefined,
            };
          }),
        };
        await writeFile(resolve(archiveDir, 'dpmatrix', `${d.season}.json`), JSON.stringify(bundle));
      } catch {
        // Ignore single cycle miss
      }
    });
  }

  // Area Exploration Reports (countries + nested sub-areas, Release-first + Beta supplement)
  const mergedCountries: Record<string, unknown>[] = [];
  const betaOnlyAreaIds = new Set<string>();
  const relCountries = Array.isArray(relAreaRes) ? relAreaRes : [];
  const betaCountries = Array.isArray(betaAreaRes) ? betaAreaRes : [];
  if (relCountries.length > 0 || betaCountries.length > 0) {
    const byCountryId = new Map<string, Record<string, unknown>>();
    const relAreaIds = new Set<string>();

    for (const rawCountry of relCountries) {
      const c = rawCountry as Record<string, unknown>;
      const id = String(c.Id ?? '');
      if (!id) continue;
      byCountryId.set(id, c);
      if (Array.isArray(c.Areas)) {
        for (const ra of c.Areas) {
          const aid = String((ra as Record<string, unknown>).AreaId ?? '');
          if (aid) relAreaIds.add(aid);
        }
      }
    }

    for (const rawCountry of betaCountries) {
      const c = rawCountry as Record<string, unknown>;
      const id = String(c.Id ?? '');
      if (!id) continue;
      const existing = byCountryId.get(id);
      if (!existing) {
        if (relCountries.length > 0) betaOnlyAreaIds.add(id);
        if (Array.isArray(c.Areas)) {
          for (const ra of c.Areas) {
            const aid = String((ra as Record<string, unknown>).AreaId ?? '');
            if (aid && relCountries.length > 0 && !relAreaIds.has(aid)) {
              betaOnlyAreaIds.add(aid);
            }
          }
        }
        byCountryId.set(id, c);
        continue;
      }

      const existingAreas = Array.isArray(existing.Areas) ? existing.Areas : [];
      const existingAreaIds = new Set(
        existingAreas.map((ra) => String((ra as Record<string, unknown>).AreaId ?? ''))
      );
      const betaAreas = Array.isArray(c.Areas) ? c.Areas : [];
      const extraAreas: unknown[] = [];
      for (const ra of betaAreas) {
        const aid = String((ra as Record<string, unknown>).AreaId ?? '');
        if (aid && !existingAreaIds.has(aid)) {
          betaOnlyAreaIds.add(aid);
          extraAreas.push(ra);
        }
      }
      if (extraAreas.length > 0) {
        byCountryId.set(id, { ...existing, Areas: [...existingAreas, ...extraAreas] });
      }
    }

    mergedCountries.push(...byCountryId.values());
  }

  if (mergedCountries.length > 0) {
    const nestedTargets: Array<{ areaId: string; title: string }> = [];
    archive.explorationCountries = mergedCountries.map((c) => {
      const rawAreas = Array.isArray(c.Areas) ? c.Areas : [];
      const areas = rawAreas
        .map((ra) => {
          const a = ra as Record<string, unknown>;
          const areaId = String(a.AreaId ?? '');
          const title = cleanText(a.Title) || `Area #${areaId}`;
          if (areaId) nestedTargets.push({ areaId, title });
          return {
            areaId,
            title,
            level: Number(a.Level ?? 2),
          };
        })
        .filter((a) => a.areaId);

      return {
        id: String(c.Id ?? ''),
        title: cleanText(c.Title) || 'Region',
        desc: cleanText(c.Desc),
        iconUrl: toWebpUrl(c.Icon) || undefined,
        logoUrl: toWebpUrl(c.Logo) || undefined,
        areas,
      };
    });

    // Also keep top-level region IDs fetchable if needed
    for (const country of archive.explorationCountries) {
      if (country.id) nestedTargets.push({ areaId: country.id, title: country.title });
    }

    const uniqueAreaIds = new Map<string, string>();
    for (const t of nestedTargets) {
      if (!uniqueAreaIds.has(t.areaId)) uniqueAreaIds.set(t.areaId, t.title);
    }

    console.log(`[sync-encore] Syncing ${uniqueAreaIds.size} Exploration Area reports...`);
    await mapConcurrent(Array.from(uniqueAreaIds.entries()), 12, async ([areaId, fallbackTitle]) => {
      try {
        const safeAreaId = assertSafeId(areaId, 'exploration-area');
        const raw = await fetchJson<Record<string, unknown>>(
          `${API_BASE}/en/arearp/${encodeURIComponent(safeAreaId)}`,
          1,
          betaOnlyAreaIds.has(areaId)
        );
        const rawReports = Array.isArray(raw.Reports) ? raw.Reports : [];
        const bundle: ArchiveAreaBundle = {
          id: areaId,
          title: cleanText(raw.Title) || fallbackTitle,
          countryTitle: cleanText(raw.CountryTitle) || 'Solaris-3',
          countryIconUrl: toWebpUrl(raw.CountryIcon) || undefined,
          countryLogoUrl: toWebpUrl(raw.CountryLogo) || undefined,
          reports: rawReports.map((rep) => {
            const r = rep as Record<string, unknown>;
            return {
              id: String(r.Id ?? ''),
              stage: Number(r.Stage ?? 1),
              unlock: Number(r.Unlock ?? 0),
              title: cleanText(r.StageTitle) || 'Field Report',
              lockText: cleanText(r.LockText) || undefined,
              picUrl: toWebpUrl(r.PicResource) || undefined,
              content: cleanText(r.Content),
            };
          }),
        };
        await writeFile(safeResolveJsonPath(resolve(archiveDir, 'areas'), areaId, 'exploration-area'), JSON.stringify(bundle));
      } catch {
        // Ignore single area miss
      }
    });
  }

  // Story quest scripts & dialogues (strictly no audio/video links)
  const uniqueStories = Array.from(new Set(allStoryIds));
  if (uniqueStories.length > 0) {
    console.log(`[sync-encore] Syncing ${uniqueStories.length} Story Quest transcripts...`);
    await mapConcurrent(uniqueStories, 18, async (sid) => {
      try {
        const safeStoryId = assertSafeId(sid, 'story');
        const raw = await fetchJson<Record<string, unknown>>(`${API_BASE}/en/story/${encodeURIComponent(safeStoryId)}`, 1);
        const rawChapters = Array.isArray(raw.Chapters) ? raw.Chapters : [];
        const bundle: ArchiveStoryBundle = {
          id: sid,
          name: cleanText(raw.Name) || `Quest #${sid}`,
          description: cleanText(raw.Description),
          questDesc: cleanText(raw.QuestDesc),
          areaIconUrl: toWebpUrl(raw.AreaIcon) || undefined,
          chapters: rawChapters.map((ch) => {
            const c = ch as Record<string, unknown>;
            const rawDialogues = Array.isArray(c.Dialogues) ? c.Dialogues : [];
            return {
              title: cleanText(c.Title) || undefined,
              dialogues:
                rawDialogues.length > 0
                  ? rawDialogues.map((d) => {
                      const dl = d as Record<string, unknown>;
                      const opts = Array.isArray(dl.Options)
                        ? dl.Options.map((o) =>
                            cleanText((o as Record<string, unknown>).PlotLineKey)
                          ).filter(Boolean)
                        : [];
                      return {
                        id: Number(dl.Id ?? 0),
                        speaker: cleanText(dl.Speaker) || 'Narrator',
                        text: cleanText(dl.PlotLineKey),
                        options: opts,
                      };
                    })
                  : undefined,
            };
          }),
        };
        await writeFile(safeResolveJsonPath(resolve(archiveDir, 'stories'), sid, 'story'), JSON.stringify(bundle));
      } catch {
        // Ignore single story miss
      }
    });
  }

  // Phone chats (WavesLine / communicator threads)
  if (Array.isArray(phoneRes)) {
    archive.phoneChats = phoneRes.map((p) => {
      const id = String(p.Id ?? '');
      return {
        id,
        name: cleanText(p.Name) || `Thread #${id}`,
        iconUrl: toWebpUrl(p.Icon ?? p.IconSmall),
        isGroupChat: Boolean(p.IsGroupChat),
        peopleNum: Number(p.PeopleNum ?? 2),
        desc: cleanText(p.Desc) || undefined,
        ...(relPhoneIds && !relPhoneIds.has(id) ? { isBeta: true } : {}),
      };
    });

    console.log(`[sync-encore] Syncing ${archive.phoneChats.length} Communicator threads...`);
    await mapConcurrent(archive.phoneChats, 16, async (chat) => {
      try {
        const safeChatId = assertSafeId(chat.id, 'phone-chat');
        const rawArr = await fetchJson<Record<string, unknown>[]>(`${API_BASE}/en/phone/${encodeURIComponent(safeChatId)}`, 1);
        const first = Array.isArray(rawArr) ? rawArr[0] : null;
        const rawDialogues = first && Array.isArray(first.Dialogues) ? first.Dialogues : [];
        const bundle: ArchivePhoneChatBundle = {
          id: chat.id,
          name: chat.name,
          messages: rawDialogues.map((d) => {
            const m = d as Record<string, unknown>;
            const opts = Array.isArray(m.Options)
              ? m.Options.map((o) => cleanText((o as Record<string, unknown>).PlotLineKey)).filter(Boolean)
              : undefined;
            return {
              id: Number(m.Id ?? 0),
              speaker: cleanText(m.Speaker) || 'System',
              text: cleanText(m.PlotLineKey),
              headIconUrl: toWebpUrl(m.HeadIconAsset) || undefined,
              emojiName: cleanText(m.EmojiName) || undefined,
              emojiIconUrl: toWebpUrl(m.EmojiIcon) || undefined,
              attachmentUrl: toWebpUrl(m.AttachmentThumbnail) || undefined,
              options: opts && opts.length > 0 ? opts : undefined,
            };
          }),
        };
        await writeFile(safeResolveJsonPath(resolve(archiveDir, 'phone'), chat.id, 'phone-chat'), JSON.stringify(bundle));
      } catch {
        // Ignore single phone thread miss
      }
    });
  }

  return archive;
}

function extractCharacterDossier(
  id: string,
  detail: Record<string, unknown>
): ResonatorDossierBundle {
  const inputsRaw = Array.isArray(detail.SkillInputs) ? detail.SkillInputs : [];
  const forteImagesSet = new Set<string>();
  const combatSummary: string[] = [];
  const forteGuideSteps: string[] = [];
  const comboInputs: ResonatorComboInput[] = [];

  for (const rawInput of inputsRaw) {
    const inp = rawInput as Record<string, unknown>;
    const singleIcon = toWebpUrl(inp.Icon);
    if (singleIcon) forteImagesSet.add(singleIcon);
    const iconList = Array.isArray(inp.IconList) ? inp.IconList : [];
    for (const url of iconList) {
      const converted = toWebpUrl(url);
      if (converted) forteImagesSet.add(converted);
    }

    if (combatSummary.length === 0 && Array.isArray(inp.SkillDescList)) {
      for (const line of inp.SkillDescList) {
        const cleaned = cleanRichSkillText(line);
        if (cleaned) combatSummary.push(cleaned);
      }
    }

    if (forteGuideSteps.length === 0 && Array.isArray(inp.DescList)) {
      for (const line of inp.DescList) {
        const cleaned = cleanRichSkillText(line);
        if (cleaned) forteGuideSteps.push(cleaned);
      }
    }

    if (comboInputs.length === 0 && Array.isArray(inp.InputDetails)) {
      for (const rawDet of inp.InputDetails) {
        const det = rawDet as Record<string, unknown>;
        const mappings = Array.isArray(det.mappings) ? det.mappings : [];
        const keyIcons: ResonatorComboInput['keyIcons'] = [];
        for (const rm of mappings) {
          const m = rm as Record<string, unknown>;
          const details = Array.isArray(m.keyDetails) ? m.keyDetails : [];
          for (const rk of details) {
            const kd = rk as Record<string, unknown>;
            const kUrl = toWebpUrl(kd.keyIconPath);
            if (kUrl) {
              keyIcons.push({
                keyName: String(kd.keyDisplayName ?? kd.keyName ?? ''),
                iconUrl: kUrl,
              });
            }
          }
        }
        let rawDesc = typeof det.description === 'string' ? det.description : '';
        if (rawDesc && keyIcons.length > 0) {
          let keyIdx = 0;
          rawDesc = rawDesc
            .replace(/\{Cus:Ipt,[^}]*\}/gi, () => {
              const k = keyIcons[keyIdx % keyIcons.length];
              keyIdx += 1;
              return k ? ` [[key:${k.keyName}]] ` : '';
            })
            .replace(/<(?:tex|img)\b[^>]*\/?>/gi, () => {
              const k = keyIcons[keyIdx % keyIcons.length];
              keyIdx += 1;
              return k ? ` [[key:${k.keyName}]] ` : '';
            });
        }
        const descText = cleanRichSkillText(rawDesc || det.description);
        if (descText || keyIcons.length > 0) {
          comboInputs.push({
            id: String(det.inputId ?? comboInputs.length),
            description: descText,
            keyIcons,
          });
        }
      }
    }
  }

  const branchesRaw = Array.isArray(detail.SkillBranches) ? detail.SkillBranches : [];
  const skillBranches: ResonatorSkillBranch[] = branchesRaw.map((rb) => {
    const b = rb as Record<string, unknown>;
    return {
      id: String(b.Id ?? ''),
      name: cleanText(b.Name) || 'Combat Mode',
      iconUrl: toWebpUrl(b.Icon) || undefined,
      description: cleanRichSkillText(b.Desc),
      isDefault: Boolean(b.IsDefault),
    };
  });

  const favor = (detail.favorRole ?? {}) as Record<string, unknown>;
  const talentDocObj = favor.TalentDoc as Record<string, unknown> | undefined;
  const talentCertObj = favor.TalentCertification as Record<string, unknown> | undefined;

  const evalContent = cleanRichSkillText(favor.TalentDoc);
  const certContent = cleanRichSkillText(favor.TalentCertification);

  const storiesRaw = Array.isArray(detail.Stories) ? detail.Stories : [];
  const stories = storiesRaw
    .map((rs) => {
      const s = rs as Record<string, unknown>;
      return {
        id: String(s.Id ?? ''),
        title: cleanText(s.Title) || 'Character Story',
        content: cleanRichSkillText(s.Content),
      };
    })
    .filter((s) => s.content);

  const goodsRaw = Array.isArray(detail.Goods) ? detail.Goods : [];
  const goods = goodsRaw
    .map((rg) => {
      const g = rg as Record<string, unknown>;
      return {
        id: String(g.Id ?? ''),
        title: cleanText(g.Title) || 'Cherished Item',
        content: cleanRichSkillText(g.Content),
        iconUrl: toWebpUrl(g.Pic) || undefined,
      };
    })
    .filter((g) => g.content || g.iconUrl);

  const wordsRaw = Array.isArray(detail.Words) ? detail.Words : [];
  const voiceLines = wordsRaw
    .map((rw) => {
      const w = rw as Record<string, unknown>;
      return {
        id: String(w.Id ?? ''),
        title: cleanText(w.Title) || 'Voice Line',
        content: cleanRichSkillText(w.Content),
      };
    })
    .filter((w) => w.content);

  const skinsRaw = Array.isArray(detail.Skins) ? detail.Skins : [];
  const skins = skinsRaw.map((rk) => {
    const k = rk as Record<string, unknown>;
    return {
      id: String(k.Id ?? ''),
      name: cleanText(k.Name) || 'Outfit',
      subtitle: cleanText(k.SubDecName) || undefined,
      description: cleanText(k.BgDescription) || undefined,
      previewUrl: toWebpUrl(k.FormationRoleCard ?? k.PayShopPreviewRoleTexturePath ?? k.PreviewRoleCard) || undefined,
      iconUrl: toWebpUrl(k.RoleHeadIconLarge ?? k.Card) || undefined,
    };
  });

  return {
    id,
    forteImages: Array.from(forteImagesSet),
    combatSummary,
    forteGuideSteps,
    comboInputs,
    skillBranches,
    voiceActors: {
      en: cleanText(favor.CVNameEn) || undefined,
      jp: cleanText(favor.CVNameJp) || undefined,
      cn: cleanText(favor.CVNameCn) || undefined,
      ko: cleanText(favor.CVNameKo) || undefined,
    },
    talentName: cleanText(favor.TalentName) || undefined,
    evaluationReport: evalContent
      ? {
          title: cleanText(talentDocObj?.Title) || 'Resonance Evaluation Report',
          content: evalContent,
        }
      : undefined,
    overclockReport: certContent
      ? {
          title: cleanText(talentCertObj?.Title) || 'Overclock Diagnostic Report',
          content: certContent,
        }
      : undefined,
    stories,
    goods,
    voiceLines,
    skins,
  };
}

async function runSync() {
  console.log(`[sync-encore] Starting sync (mode=${includeBeta ? 'release+beta' : 'release-only'})...`);
  await mkdir(OUT_DIR, { recursive: true });

  const icons: IconCatalog = structuredClone(FALLBACK_ICONS);
  let resonators: Resonator[] = FALLBACK_RESONATORS;
  let weapons: Weapon[] = FALLBACK_WEAPONS;
  let echoes: Echo[] = FALLBACK_ECHOES;
  let sonataSets: SonataSet[] = FALLBACK_SONATA_SETS;
  let monsters: Monster[] = FALLBACK_MONSTERS;
  let items: GameItem[] = FALLBACK_ITEMS;
  let archive: ArchiveData = structuredClone(FALLBACK_ARCHIVE);
  let source: DataManifest['source'] = 'fallback';
  let gameVersion = 'encore-release';

  try {
    const langIndex = await fetchJson<{ routes?: string[] }>(`${API_BASE}/en`);
    const routes = new Set(langIndex.routes ?? []);
    console.log(`[sync-encore] Discovered ${routes.size} Encore routes.`);

    // 0. Items FIRST + enrich descriptions for material/upgrade/consumable/echo items
    const itemLookup = new Map<string, GameItem>();
    if (routes.has('item')) {
      const [relItemResp, betaItemResp] = await Promise.all([
        fetchJson<{ itemList?: Record<string, unknown>[] }>(`${API_BASE}/en/item`, 2, false),
        includeBeta
          ? fetchJson<{ itemList?: Record<string, unknown>[] }>(`${API_BASE}/en/item`, 1, true).catch(
              () => ({ itemList: [] })
            )
          : Promise.resolve(null),
      ]);
      const mergedItems = mergeReleaseAndBetaLists(
        relItemResp.itemList ?? [],
        betaItemResp?.itemList ?? [],
        (i) => String(i.Name ?? '')
      );
      const itemSourceById = new Map<string, MergedSummary>();
      for (const m of mergedItems) {
        const id = String(m.summary.Id ?? '');
        if (id) itemSourceById.set(id, m);
      }
      const baseItems = normalizeItems(mergedItems.map((m) => m.summary)).map((item) =>
        itemSourceById.get(item.id)?.isBeta ? { ...item, isBeta: true } : item
      );
      console.log(`[sync-encore] Indexed ${baseItems.length} Items; enriching details...`);

      const enriched = await mapConcurrent(baseItems, 24, async (item) => {
        try {
          const detail = await fetchJson<Record<string, unknown>>(
            `${API_BASE}/en/item/${item.id}`,
            1,
            itemSourceById.get(item.id)?.useBeta ?? false
          );
          const accessRaw = Array.isArray(detail.AccessDescriptions)
            ? detail.AccessDescriptions
            : [];
          const access = accessRaw.map((a) => cleanText(a)).filter(Boolean);
          return {
            ...item,
            description: cleanText(detail.AttributesDescription) || undefined,
            bgDescription: cleanText(detail.BgDescription) || undefined,
            access: access.length > 0 ? access : undefined,
          };
        } catch {
          return item;
        }
      });

      items = enriched;
      for (const item of items) itemLookup.set(item.id, item);

      const shell = itemLookup.get('2');
      if (shell?.iconUrl) icons.shellCreditIcon = shell.iconUrl;
      const potion = items.find((i) => i.name.includes('Premium Resonance Potion'));
      if (potion?.iconUrl) icons.expPotionIcon = potion.iconUrl;
      const core = items.find((i) => i.name.includes('Premium Energy Core'));
      if (core?.iconUrl) icons.energyCoreIcon = core.iconUrl;
    }

    // 1. Characters (+ per-character dossier bundles with Forte PNGs & lore)
    if (routes.has('character')) {
      const charDir = resolve(OUT_DIR, 'characters');
      await mkdir(charDir, { recursive: true });
      const [relCharListResp, betaCharListResp] = await Promise.all([
        fetchJson<{ roleList?: Record<string, unknown>[] }>(`${API_BASE}/en/character`, 2, false),
        includeBeta
          ? fetchJson<{ roleList?: Record<string, unknown>[] }>(
              `${API_BASE}/en/character`,
              1,
              true
            ).catch(() => ({ roleList: [] }))
          : Promise.resolve(null),
      ]);
      const mergedChars = mergeReleaseAndBetaLists(
        relCharListResp.roleList ?? [],
        betaCharListResp?.roleList ?? [],
        (c) => String(c.Name ?? '')
      );
      console.log(`[sync-encore] Fetching ${mergedChars.length} Resonator details...`);
      const fetchedChars = await mapConcurrent(mergedChars, 8, async (entry) => {
        const { summary, isBeta, useBeta } = entry;
        try {
          const charId = assertSafeId(summary.Id, 'character');
          const detail = await fetchJson<Record<string, unknown>>(
            `${API_BASE}/en/character/${encodeURIComponent(charId)}`,
            2,
            useBeta
          );
          const resonator = normalizeCharacter(summary, detail, itemLookup, icons);
          if (isPlaceholderName(resonator.name)) return null;
          if (isBeta) {
            resonator.isBeta = true;
          }
          const dossier = extractCharacterDossier(resonator.id, detail);
          await writeFile(safeResolveJsonPath(charDir, resonator.id, 'character'), JSON.stringify(dossier));
          return resonator;
        } catch (err) {
          console.warn(`[sync-encore] Skipped character ${String(summary.Id)}:`, err);
          return null;
        }
      });
      const validChars = fetchedChars.filter((c): c is Resonator => c !== null);
      if (validChars.length > 0) {
        const seenSlugs = new Map<string, number>();
        resonators = validChars.map((r) => {
          const count = seenSlugs.get(r.slug) ?? 0;
          seenSlugs.set(r.slug, count + 1);
          if (count === 0) return r;
          return { ...r, slug: `${r.slug}-${r.attribute.toLowerCase()}` };
        });
      }
    }

    // 2. Weapons
    if (routes.has('weapon')) {
      const [relWeapListResp, betaWeapListResp] = await Promise.all([
        fetchJson<{ weapons?: Record<string, unknown>[] }>(`${API_BASE}/en/weapon`, 2, false),
        includeBeta
          ? fetchJson<{ weapons?: Record<string, unknown>[] }>(
              `${API_BASE}/en/weapon`,
              1,
              true
            ).catch(() => ({ weapons: [] }))
          : Promise.resolve(null),
      ]);
      const mergedWeapons = mergeReleaseAndBetaLists(
        relWeapListResp.weapons ?? [],
        betaWeapListResp?.weapons ?? [],
        (w) => String(w.Name ?? '')
      );
      console.log(`[sync-encore] Fetching ${mergedWeapons.length} Weapon details...`);
      const fetchedWeapons = await mapConcurrent(mergedWeapons, 10, async (entry) => {
        const { summary, isBeta, useBeta } = entry;
        try {
          const detail = await fetchJson<Record<string, unknown>>(
            `${API_BASE}/en/weapon/${String(summary.Id)}`,
            2,
            useBeta
          );
          const weapon = normalizeWeapon(summary, detail, itemLookup, icons);
          if (isPlaceholderName(weapon.name)) return null;
          if (isBeta) {
            weapon.isBeta = true;
          }
          return weapon;
        } catch (err) {
          console.warn(`[sync-encore] Skipped weapon ${String(summary.Id)}:`, err);
          return null;
        }
      });
      const validWeapons = fetchedWeapons.filter((w): w is Weapon => w !== null);
      if (validWeapons.length > 0) weapons = validWeapons;
    }

    // 3. Echoes & Sonata Sets
    if (routes.has('echo')) {
      const [relEchoListResp, betaEchoListResp] = await Promise.all([
        fetchJson<{ Echo?: Record<string, unknown>[] }>(`${API_BASE}/en/echo`, 2, false),
        includeBeta
          ? fetchJson<{ Echo?: Record<string, unknown>[] }>(`${API_BASE}/en/echo`, 1, true).catch(
              () => ({ Echo: [] })
            )
          : Promise.resolve(null),
      ]);
      const mergedEchoes = mergeReleaseAndBetaLists(
        relEchoListResp.Echo ?? [],
        betaEchoListResp?.Echo ?? [],
        (e) => String(e.Name ?? '')
      );
      const betaOnlyEchoIds = new Set(
        mergedEchoes.filter((m) => m.isBeta).map((m) => String(m.summary.Id ?? ''))
      );
      const validMergedEchoes = mergedEchoes.filter((m) => isValidEchoEntry(m.summary, null));
      console.log(`[sync-encore] Fetching details for ${validMergedEchoes.length} valid Echoes...`);
      const echoEntries = await mapConcurrent(validMergedEchoes, 14, async (entry) => {
        const { summary, useBeta } = entry;
        try {
          const detail = await fetchJson<Record<string, unknown>>(
            `${API_BASE}/en/echo/${String(summary.Id)}`,
            2,
            useBeta
          );
          return { summary, detail };
        } catch {
          return { summary, detail: null };
        }
      });
      const normalized = normalizeEchoesAndSonatas(echoEntries);
      if (normalized.echoes.length > 0) {
        echoes = normalized.echoes.map((e) =>
          betaOnlyEchoIds.has(e.id) ? { ...e, isBeta: true } : e
        );
      }
      if (normalized.sonataSets.length > 0) {
        const releaseSonataIds = new Set<string>();
        for (const e of echoes) {
          if (!e.isBeta) {
            for (const sid of e.sonataIds) releaseSonataIds.add(sid);
          }
        }
        sonataSets = normalized.sonataSets.map((s) =>
          includeBeta && releaseSonataIds.size > 0 && !releaseSonataIds.has(s.id)
            ? { ...s, isBeta: true }
            : s
        );
      }
    }

    // 4. Monsters (detail descriptions, resistances & Lv.1-120 stats)
    if (routes.has('monster')) {
      const [relMonsterResp, betaMonsterResp] = await Promise.all([
        fetchJson<{ monsterList?: Record<string, unknown>[] }>(`${API_BASE}/en/monster`, 2, false),
        includeBeta
          ? fetchJson<{ monsterList?: Record<string, unknown>[] }>(
              `${API_BASE}/en/monster`,
              1,
              true
            ).catch(() => ({ monsterList: [] }))
          : Promise.resolve(null),
      ]);
      const mergedMonsters = mergeReleaseAndBetaLists(
        relMonsterResp.monsterList ?? [],
        betaMonsterResp?.monsterList ?? [],
        (m) => String(m.Name ?? '')
      );
      console.log(`[sync-encore] Fetching details for ${mergedMonsters.length} Monsters...`);
      const fetchedMonsters = await mapConcurrent(mergedMonsters, 16, async (entry) => {
        const { summary, isBeta, useBeta } = entry;
        try {
          const detail = await fetchJson<Record<string, unknown>>(
            `${API_BASE}/en/monster/${String(summary.Id)}`,
            1,
            useBeta
          );
          const monster = normalizeMonsterDetail(summary, detail);
          return monster && isBeta ? { ...monster, isBeta: true } : monster;
        } catch {
          const monster = normalizeMonsterDetail(summary, null);
          return monster && isBeta ? { ...monster, isBeta: true } : monster;
        }
      });
      const rawMonsters = fetchedMonsters.filter((m): m is Monster => m !== null);

      // Build base monster lookup so Phantom / zero-stat variants inherit stats & resistances from their base form
      const normalizeMonsterKey = (rawName: string) =>
        rawName
          .replace(/^phantom:\s*/i, '')
          .replace(/[:\-–—\s]+/g, ' ')
          .trim()
          .toLowerCase();

      const baseMonsterByName = new Map<string, Monster>();
      for (const m of rawMonsters) {
        const key = normalizeMonsterKey(m.name);
        const hp90 = m.levelCurve?.[89]?.[0] ?? 0;
        const existing = baseMonsterByName.get(key);
        if (hp90 > 0 && (!existing || (existing.levelCurve?.[89]?.[0] ?? 0) === 0)) {
          baseMonsterByName.set(key, m);
        }
      }

      monsters = rawMonsters.map((m) => {
        const hp90 = m.levelCurve?.[89]?.[0] ?? 0;
        const isPhantom = /^phantom:\s*/i.test(m.name);
        if (!isPhantom && hp90 > 0) return m;

        const baseName = normalizeMonsterKey(m.name);
        const base = baseMonsterByName.get(baseName);
        if (!base) return m;

        return {
          ...m,
          levelStats: isPhantom || hp90 === 0 ? base.levelStats : m.levelStats,
          levelCurve: isPhantom || hp90 === 0 ? base.levelCurve : m.levelCurve,
          resistances: m.resistances.length > 0 ? m.resistances : base.resistances,
        };
      });
      console.log(`[sync-encore] Normalized ${monsters.length} Monsters.`);
    }

    // 5. Remaining Archive Topics (with full detail bundles)
    archive = await fetchArchiveTopics(routes, itemLookup, OUT_DIR);

    for (const [attr, url] of Object.entries(icons.attributes)) {
      icons.stats[`${attr} DMG%`] = url;
      icons.stats[`${attr} DMG`] = url;
    }

    let detectedVer: string | null = null;
    if (routes.has('new')) {
      try {
        const newResp = await fetchJson<unknown>(`${API_BASE}/en/new`, 1, false);
        const firstEntry = Array.isArray(newResp) ? newResp[0] : newResp;
        if (firstEntry && typeof firstEntry === 'object' && 'GameVer' in firstEntry) {
          const rawVer = firstEntry.GameVer;
          if (typeof rawVer === 'string' && rawVer.trim().length > 0) {
            detectedVer = rawVer.trim();
          }
        }
      } catch {
        // Keep fallback gameVersion detection below if /en/new is unavailable.
      }
    }
    if (detectedVer) {
      gameVersion = `v${detectedVer}`;
    } else if (archive.endgame.toaSeasons.length > 0) {
      gameVersion = includeBeta
        ? 'Encore Beta'
        : `Live (ToA S${archive.endgame.toaSeasons.length})`;
    }

    source = 'hybrid';
  } catch (err) {
    console.warn('[sync-encore] Encore API unreachable; using offline fallback seed:', err);
    source = 'fallback';
    gameVersion = 'Offline Seed';
  }

  // 5b. Audit & heal broken upstream images (prune 404 gallery slides + Fandom fallbacks)
  if (source === 'hybrid') {
    await auditAndHealImages({ resonators, weapons, echoes, monsters });
  }

  // 6. All Solaris-3 World Maps + real icons (+ supplemental Appsample maps for new regions)
  const worldMaps: WorldMapConfig[] = await syncWorldMaps(OUT_DIR, {
    explorationCountries: archive.explorationCountries,
  });
  const mapPins = SOLARIS_MAP_PINS;

  // 7. Tacet Fields, Nightmare Nests & TD Nests synced from Fandom Wiki + Encore data
  const tacetCatalog = await syncTacetCatalog({
    sonataSets,
    echoes,
    explorationCountries: archive.explorationCountries,
    outDir: OUT_DIR,
  });

  const archiveEntries =
    archive.namecards.length +
    archive.titles.length +
    archive.terms.length +
    archive.infoEntries.length +
    archive.achievements.length;

  let conveneBanners: unknown[] = [];
  try {
    const parsed: unknown = JSON.parse(
      await readFile(resolve(OUT_DIR, 'convene-banners.json'), 'utf8')
    );
    if (Array.isArray(parsed)) conveneBanners = parsed;
  } catch {
    conveneBanners = [];
  }

  let characterBuilds: unknown[] = [];
  try {
    const parsedBuilds: unknown = JSON.parse(
      await readFile(resolve(OUT_DIR, 'character-builds.json'), 'utf8')
    );
    if (Array.isArray(parsedBuilds)) characterBuilds = parsedBuilds;
  } catch {
    characterBuilds = [];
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
        conveneBanners,
        characterBuilds,
        tacetCatalog,
      })
    )
    .digest('hex')
    .slice(0, 16);

  const manifest: DataManifest = {
    schemaVersion: 9,
    gameVersion,
    syncedAt: new Date().toISOString(),
    source,
    contentHash,
    counts: {
      resonators: resonators.length,
      weapons: weapons.length,
      echoes: echoes.length,
      sonataSets: sonataSets.length,
      monsters: monsters.length,
      items: items.length,
      worldMaps: worldMaps.length,
      mapPins: mapPins.length,
      archiveEntries,
      conveneBanners: conveneBanners.length,
      characterBuilds: characterBuilds.length,
      tacetFields: tacetCatalog.fields.length,
      nightmareNests: tacetCatalog.nightmareNests.length,
      tdNests: tacetCatalog.tdNests.length,
    },
  };

  await Promise.all([
    writeFile(resolve(OUT_DIR, 'resonators.json'), JSON.stringify(resonators, null, 2)),
    writeFile(resolve(OUT_DIR, 'weapons.json'), JSON.stringify(weapons, null, 2)),
    writeFile(resolve(OUT_DIR, 'echoes.json'), JSON.stringify(echoes, null, 2)),
    writeFile(resolve(OUT_DIR, 'sonata-sets.json'), JSON.stringify(sonataSets, null, 2)),
    writeFile(resolve(OUT_DIR, 'monsters.json'), JSON.stringify(monsters)),
    writeFile(resolve(OUT_DIR, 'items.json'), JSON.stringify(items)),
    writeFile(resolve(OUT_DIR, 'world-maps.json'), JSON.stringify(worldMaps, null, 2)),
    writeFile(resolve(OUT_DIR, 'map-pins.json'), JSON.stringify(mapPins, null, 2)),
    writeFile(resolve(OUT_DIR, 'archive.json'), JSON.stringify(archive, null, 2)),
    writeFile(resolve(OUT_DIR, 'icons.json'), JSON.stringify(icons, null, 2)),
    writeFile(resolve(OUT_DIR, 'tacet-fields.json'), JSON.stringify(tacetCatalog, null, 2)),
    writeFile(resolve(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2)),
  ]);

  console.log('[sync-encore] Done!', JSON.stringify(manifest));
}

async function fetchFandomFallbackIcons(names: readonly string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const uniqueNames = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
  for (let i = 0; i < uniqueNames.length; i += 40) {
    const chunk = uniqueNames.slice(i, i + 40);
    try {
      const url = new URL('https://wutheringwaves.fandom.com/api.php');
      url.searchParams.set('action', 'query');
      url.searchParams.set('prop', 'pageimages');
      url.searchParams.set('pithumbsize', '256');
      url.searchParams.set('redirects', '1');
      url.searchParams.set('format', 'json');
      url.searchParams.set('titles', chunk.join('|'));
      const res = await fetch(url.toString(), {
        headers: { 'User-Agent': 'WooWa/1.0' },
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            { title?: string; missing?: boolean; thumbnail?: { source?: string } }
          >;
          redirects?: Array<{ from?: string; to?: string }>;
          normalized?: Array<{ from?: string; to?: string }>;
        };
      };
      const thumbByTitle = new Map<string, string>();
      for (const page of Object.values(data.query?.pages ?? {})) {
        const src = page.thumbnail?.source;
        if (!page.missing && typeof page.title === 'string' && typeof src === 'string' && src) {
          thumbByTitle.set(page.title.toLowerCase(), src);
          result.set(page.title.toLowerCase(), src);
        }
      }
      for (const red of data.query?.redirects ?? []) {
        if (red.from && red.to) {
          const thumb = thumbByTitle.get(red.to.toLowerCase());
          if (thumb) result.set(red.from.toLowerCase(), thumb);
        }
      }
      for (const norm of data.query?.normalized ?? []) {
        if (norm.from && norm.to) {
          const thumb = result.get(norm.to.toLowerCase());
          if (thumb) result.set(norm.from.toLowerCase(), thumb);
        }
      }
    } catch {
      // Skip chunk on network failure
    }
  }
  return result;
}

async function auditAndHealImages(params: {
  resonators: Resonator[];
  weapons: Weapon[];
  echoes: Echo[];
  monsters: Monster[];
}): Promise<void> {
  const headCache = new Map<string, boolean>();
  const checkUrlOk = async (url: string | undefined): Promise<boolean> => {
    if (!url) return false;
    const cached = headCache.get(url);
    if (cached !== undefined) return cached;
    try {
      const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(5_000) });
      const ok = res.ok;
      headCache.set(url, ok);
      return ok;
    } catch {
      headCache.set(url, false);
      return false;
    }
  };

  // Pre-collect unique URLs to check concurrently
  const urlsToCheck = new Set<string>();
  for (const r of params.resonators) {
    if (r.iconUrl) urlsToCheck.add(r.iconUrl);
    if (r.portraitUrl) urlsToCheck.add(r.portraitUrl);
    for (const g of r.galleryImages ?? []) {
      if (g.url) urlsToCheck.add(g.url);
    }
  }
  for (const w of params.weapons) {
    if (w.iconUrl) urlsToCheck.add(w.iconUrl);
    if (w.splashUrl) urlsToCheck.add(w.splashUrl);
  }
  for (const e of params.echoes) {
    if (e.iconUrl) urlsToCheck.add(e.iconUrl);
  }
  for (const m of params.monsters) {
    if (m.iconUrl) urlsToCheck.add(m.iconUrl);
  }

  await mapConcurrent([...urlsToCheck], 24, async (url) => {
    await checkUrlOk(url);
  });

  let prunedSlides = 0;
  let filledFallbacks = 0;
  let upstreamMissing = 0;
  const fandomLookupNames: string[] = [];

  for (const r of params.resonators) {
    if (r.galleryImages && r.galleryImages.length > 1) {
      const validSlides = r.galleryImages.filter((g) => headCache.get(g.url) !== false);
      if (validSlides.length > 0 && validSlides.length < r.galleryImages.length) {
        prunedSlides += r.galleryImages.length - validSlides.length;
        r.galleryImages = validSlides;
      }
    }
    if (r.portraitUrl && headCache.get(r.portraitUrl) === false) {
      if (r.iconUrl && headCache.get(r.iconUrl) !== false) {
        r.portraitUrl = r.iconUrl;
        filledFallbacks++;
      } else {
        fandomLookupNames.push(r.name);
      }
    }
  }

  for (const w of params.weapons) {
    const iconOk = Boolean(w.iconUrl && headCache.get(w.iconUrl) !== false);
    const splashOk = Boolean(w.splashUrl && headCache.get(w.splashUrl) !== false);
    if (!splashOk && iconOk) {
      w.splashUrl = w.iconUrl;
      filledFallbacks++;
    }
    if (!iconOk) fandomLookupNames.push(w.name);
  }

  const workingEchoIconByName = new Map<string, string>();
  for (const e of params.echoes) {
    if (e.iconUrl && headCache.get(e.iconUrl) !== false) {
      workingEchoIconByName.set(e.name.trim().toLowerCase(), e.iconUrl);
    } else {
      fandomLookupNames.push(e.name);
    }
  }
  for (const m of params.monsters) {
    if (!m.iconUrl || headCache.get(m.iconUrl) === false) {
      const inherited = workingEchoIconByName.get(m.name.trim().toLowerCase());
      if (inherited) {
        m.iconUrl = inherited;
        filledFallbacks++;
      } else {
        fandomLookupNames.push(m.name);
      }
    }
  }

  const fandomThumbs =
    fandomLookupNames.length > 0 ? await fetchFandomFallbackIcons(fandomLookupNames) : new Map<string, string>();

  for (const r of params.resonators) {
    if ((!r.portraitUrl || headCache.get(r.portraitUrl) === false) && (!r.iconUrl || headCache.get(r.iconUrl) === false)) {
      const thumb = fandomThumbs.get(r.name.trim().toLowerCase());
      if (thumb) {
        r.portraitUrl = thumb;
        if (!r.iconUrl || headCache.get(r.iconUrl) === false) r.iconUrl = thumb;
        filledFallbacks++;
      } else {
        upstreamMissing++;
      }
    }
  }
  for (const w of params.weapons) {
    if (!w.iconUrl || headCache.get(w.iconUrl) === false) {
      const thumb = fandomThumbs.get(w.name.trim().toLowerCase());
      if (thumb) {
        w.iconUrl = thumb;
        if (!w.splashUrl || headCache.get(w.splashUrl) === false) w.splashUrl = thumb;
        filledFallbacks++;
      } else {
        upstreamMissing++;
      }
    }
  }
  for (const e of params.echoes) {
    if (!e.iconUrl || headCache.get(e.iconUrl) === false) {
      const thumb = fandomThumbs.get(e.name.trim().toLowerCase());
      if (thumb) {
        e.iconUrl = thumb;
        filledFallbacks++;
      } else {
        upstreamMissing++;
      }
    }
  }
  for (const m of params.monsters) {
    if (!m.iconUrl || headCache.get(m.iconUrl) === false) {
      const thumb = fandomThumbs.get(m.name.trim().toLowerCase());
      if (thumb) {
        m.iconUrl = thumb;
        filledFallbacks++;
      } else {
        upstreamMissing++;
      }
    }
  }

  console.log(
    `[sync-encore] Image audit: pruned ${prunedSlides} broken gallery slide(s), filled ${filledFallbacks} fallback(s), ${upstreamMissing} upstream 404 URL(s) awaiting CDN upload.`
  );
}

runSync().catch((err) => {
  console.error('[sync-encore] Fatal error:', err);
  process.exit(1);
});

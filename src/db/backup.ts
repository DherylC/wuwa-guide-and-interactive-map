import { sanitizeHexColor } from '../lib/sanitizeUrl.ts';
import type {
  ConveneInventoryItem,
  ConvenePoolState,
  ConvenePoolType,
  ConvenePullRecord,
  ConveneStateRecord,
  ConveneWalletState,
} from '../types/convene.ts';
import type {
  CollectedPin,
  CustomPin,
  CustomRoute,
  UserBackupPayload,
} from '../types/user.ts';
import type {
  RolledEchoRecord,
  RolledEchoStat,
  TacetSourceKind,
  TacetStateRecord,
} from '../types/tacet.ts';
import { db } from './schema.ts';

const MAX_BACKUP_JSON_BYTES = 10 * 1024 * 1024;
const MAX_COLLECTED_PINS = 50_000;
const MAX_CUSTOM_PINS = 2_000;
const MAX_CUSTOM_ROUTES = 2_000;
const MAX_ROUTE_POINTS = 5_000;
const MAX_CONVENE_STATE = 5;
const MAX_CONVENE_HISTORY = 50_000;
const MAX_CONVENE_INVENTORY = 5_000;
const MAX_TACET_STATE = 5;
const MAX_TACET_KEPT_ECHOES = 5_000;
const MAX_WALLET_VALUE = 1_000_000_000;

const VALID_TACET_SOURCE_KINDS: readonly TacetSourceKind[] = [
  'tacet-field',
  'custom-sonata',
  'nightmare-nest',
  'td-nest',
  'boss',
];

const VALID_POOL_TYPES: readonly ConvenePoolType[] = [
  'featured-resonator',
  'featured-weapon',
  'standard-resonator',
  'standard-weapon',
];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readBoundedString(
  raw: unknown,
  maxLen: number,
  fallback = ''
): string | null {
  if (typeof raw !== 'string') return fallback || null;
  const trimmed = raw.trim();
  if (!trimmed) return fallback || null;
  return trimmed.slice(0, maxLen);
}

function readBoundedInt(
  raw: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  const floored = Math.floor(raw);
  if (floored < min) return min;
  if (floored > max) return max;
  return floored;
}

function readFiniteCoord(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  if (Math.abs(raw) > 1_000_000) return null;
  return raw;
}

function isConvenePoolType(value: unknown): value is ConvenePoolType {
  return (
    typeof value === 'string' &&
    (VALID_POOL_TYPES as readonly string[]).includes(value)
  );
}

function sanitizeCollectedPin(raw: unknown): CollectedPin | null {
  if (!isObject(raw)) return null;
  const pinId = readBoundedString(raw.pinId, 160);
  if (!pinId) return null;
  const collectedAt =
    readBoundedString(raw.collectedAt, 64, new Date().toISOString()) ??
    new Date().toISOString();
  return { pinId, collectedAt };
}

function sanitizeCustomPin(raw: unknown): CustomPin | null {
  if (!isObject(raw)) return null;
  const id = readBoundedString(raw.id, 128);
  const x = readFiniteCoord(raw.x);
  const y = readFiniteCoord(raw.y);
  if (!id || x === null || y === null) return null;
  return {
    id,
    name: readBoundedString(raw.name, 120, 'Pin') ?? 'Pin',
    region: readBoundedString(raw.region, 64, 'huanglong') ?? 'huanglong',
    category: readBoundedString(raw.category, 64, 'custom') ?? 'custom',
    x,
    y,
    ...(typeof raw.notes === 'string' && raw.notes.trim()
      ? { notes: raw.notes.trim().slice(0, 500) }
      : {}),
    createdAt:
      readBoundedString(raw.createdAt, 64, new Date().toISOString()) ??
      new Date().toISOString(),
  };
}

function sanitizeCustomRoute(raw: unknown): CustomRoute | null {
  if (!isObject(raw) || !Array.isArray(raw.points)) return null;
  const id = readBoundedString(raw.id, 128);
  if (!id) return null;

  const points: Array<{ x: number; y: number }> = [];
  for (const pt of raw.points.slice(0, MAX_ROUTE_POINTS)) {
    if (!isObject(pt)) continue;
    const x = readFiniteCoord(pt.x);
    const y = readFiniteCoord(pt.y);
    if (x !== null && y !== null) points.push({ x, y });
  }

  return {
    id,
    name: readBoundedString(raw.name, 120, 'Route') ?? 'Route',
    region: readBoundedString(raw.region, 64, 'huanglong') ?? 'huanglong',
    points,
    color: sanitizeHexColor(raw.color, '#34d399'),
    visible: typeof raw.visible === 'boolean' ? raw.visible : true,
    createdAt:
      readBoundedString(raw.createdAt, 64, new Date().toISOString()) ??
      new Date().toISOString(),
    updatedAt:
      readBoundedString(raw.updatedAt, 64, new Date().toISOString()) ??
      new Date().toISOString(),
  };
}

function sanitizeWallet(raw: unknown): ConveneWalletState {
  const w = isObject(raw) ? raw : {};
  return {
    astrites: readBoundedInt(w.astrites, 0, MAX_WALLET_VALUE, 0),
    radiantTides: readBoundedInt(w.radiantTides, 0, MAX_WALLET_VALUE, 0),
    forgingTides: readBoundedInt(w.forgingTides, 0, MAX_WALLET_VALUE, 0),
    lustrousTides: readBoundedInt(w.lustrousTides, 0, MAX_WALLET_VALUE, 0),
    afterglowCoral: readBoundedInt(w.afterglowCoral, 0, MAX_WALLET_VALUE, 0),
    oscillatedCoral: readBoundedInt(w.oscillatedCoral, 0, MAX_WALLET_VALUE, 0),
    spentAstrites: readBoundedInt(w.spentAstrites, 0, MAX_WALLET_VALUE, 0),
    spentRadiantTides: readBoundedInt(w.spentRadiantTides, 0, MAX_WALLET_VALUE, 0),
    spentForgingTides: readBoundedInt(w.spentForgingTides, 0, MAX_WALLET_VALUE, 0),
    spentLustrousTides: readBoundedInt(w.spentLustrousTides, 0, MAX_WALLET_VALUE, 0),
    earnedAfterglowCoral: readBoundedInt(
      w.earnedAfterglowCoral,
      0,
      MAX_WALLET_VALUE,
      0
    ),
    earnedOscillatedCoral: readBoundedInt(
      w.earnedOscillatedCoral,
      0,
      MAX_WALLET_VALUE,
      0
    ),
  };
}

function sanitizePoolState(
  poolType: ConvenePoolType,
  raw: unknown
): ConvenePoolState {
  const p = isObject(raw) ? raw : {};
  const now = new Date().toISOString();
  return {
    poolType,
    pity5: readBoundedInt(p.pity5, 0, 80, 0),
    pity4: readBoundedInt(p.pity4, 0, 10, 0),
    guaranteed5: Boolean(p.guaranteed5),
    guaranteed4: Boolean(p.guaranteed4),
    totalPulls: readBoundedInt(p.totalPulls, 0, MAX_WALLET_VALUE, 0),
    fiveStarCount: readBoundedInt(p.fiveStarCount, 0, MAX_WALLET_VALUE, 0),
    fourStarCount: readBoundedInt(p.fourStarCount, 0, MAX_WALLET_VALUE, 0),
    won5050Count: readBoundedInt(p.won5050Count, 0, MAX_WALLET_VALUE, 0),
    lost5050Count: readBoundedInt(p.lost5050Count, 0, MAX_WALLET_VALUE, 0),
    ...(typeof p.selectedTargetId === 'string' && p.selectedTargetId.trim()
      ? { selectedTargetId: p.selectedTargetId.trim().slice(0, 128) }
      : {}),
    updatedAt: readBoundedString(p.updatedAt, 64, now) ?? now,
  };
}

function sanitizeConveneStateRecord(raw: unknown): ConveneStateRecord | null {
  if (!isObject(raw) || raw.id !== 'default') return null;
  if (!isObject(raw.wallet) || !isObject(raw.pools)) return null;

  const mode = raw.mode === 'budget' ? 'budget' : 'sandbox';
  const pools: Record<ConvenePoolType, ConvenePoolState> = {
    'featured-resonator': sanitizePoolState(
      'featured-resonator',
      raw.pools['featured-resonator']
    ),
    'featured-weapon': sanitizePoolState(
      'featured-weapon',
      raw.pools['featured-weapon']
    ),
    'standard-resonator': sanitizePoolState(
      'standard-resonator',
      raw.pools['standard-resonator']
    ),
    'standard-weapon': sanitizePoolState(
      'standard-weapon',
      raw.pools['standard-weapon']
    ),
  };

  return {
    id: 'default',
    mode,
    skipAnimation: Boolean(raw.skipAnimation),
    wallet: sanitizeWallet(raw.wallet),
    pools,
    updatedAt:
      readBoundedString(raw.updatedAt, 64, new Date().toISOString()) ??
      new Date().toISOString(),
  };
}

function sanitizeConvenePullRecord(raw: unknown): ConvenePullRecord | null {
  if (!isObject(raw)) return null;
  const id = readBoundedString(raw.id, 128);
  const itemId = readBoundedString(raw.itemId, 128);
  const timestamp = readBoundedString(raw.timestamp, 64);
  if (!id || !itemId || !timestamp || !isConvenePoolType(raw.poolType)) {
    return null;
  }
  if (raw.itemKind !== 'resonator' && raw.itemKind !== 'weapon') return null;
  if (raw.rarity !== 3 && raw.rarity !== 4 && raw.rarity !== 5) return null;

  return {
    id,
    pullNumber: readBoundedInt(raw.pullNumber, 0, MAX_WALLET_VALUE, 1),
    poolType: raw.poolType,
    bannerId: readBoundedString(raw.bannerId, 128, 'unknown') ?? 'unknown',
    bannerTitle: readBoundedString(raw.bannerTitle, 160, 'Convene') ?? 'Convene',
    bannerVersion: readBoundedString(raw.bannerVersion, 32, '1.0') ?? '1.0',
    itemId,
    itemKind: raw.itemKind,
    itemName: readBoundedString(raw.itemName, 160, itemId) ?? itemId,
    rarity: raw.rarity,
    pityUsed: readBoundedInt(raw.pityUsed, 0, 80, 1),
    wasFeatured: Boolean(raw.wasFeatured),
    wasGuaranteed: Boolean(raw.wasGuaranteed),
    ...(typeof raw.won5050 === 'boolean' ? { won5050: raw.won5050 } : {}),
    afterglowCoral: readBoundedInt(raw.afterglowCoral, 0, 1000, 0),
    oscillatedCoral: readBoundedInt(raw.oscillatedCoral, 0, 1000, 0),
    copyNumber: readBoundedInt(raw.copyNumber, 1, MAX_WALLET_VALUE, 1),
    timestamp,
  };
}

function sanitizeConveneInventoryItem(
  raw: unknown
): ConveneInventoryItem | null {
  if (!isObject(raw)) return null;
  const itemKey = readBoundedString(raw.itemKey, 160);
  const itemId = readBoundedString(raw.itemId, 128);
  if (!itemKey || !itemId) return null;
  if (raw.itemKind !== 'resonator' && raw.itemKind !== 'weapon') return null;
  if (raw.rarity !== 3 && raw.rarity !== 4 && raw.rarity !== 5) return null;
  const now = new Date().toISOString();

  return {
    itemKey,
    itemId,
    itemKind: raw.itemKind,
    rarity: raw.rarity,
    count: readBoundedInt(raw.count, 1, MAX_WALLET_VALUE, 1),
    firstObtainedAt: readBoundedString(raw.firstObtainedAt, 64, now) ?? now,
    lastObtainedAt: readBoundedString(raw.lastObtainedAt, 64, now) ?? now,
  };
}

function mapBounded<T>(
  raw: unknown,
  limit: number,
  mapper: (entry: unknown) => T | null
): T[] {
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const item of raw.slice(0, limit)) {
    const clean = mapper(item);
    if (clean !== null) out.push(clean);
  }
  return out;
}

function sanitizeRolledEchoStat(raw: unknown): RolledEchoStat | null {
  if (!isObject(raw)) return null;
  const stat = readBoundedString(raw.stat, 64, '');
  if (!stat) return null;
  const value = readBoundedString(raw.value, 32, '');
  if (!value) return null;
  if (typeof raw.numericValue !== 'number' || !Number.isFinite(raw.numericValue)) {
    return null;
  }
  const isPercent =
    typeof raw.isPercent === 'boolean' ? raw.isPercent : value.endsWith('%');
  return {
    stat,
    value,
    numericValue: raw.numericValue,
    isPercent,
  };
}

function sanitizeTacetStateRecord(raw: unknown): TacetStateRecord | null {
  if (!isObject(raw) || raw.id !== 'default') return null;
  const updatedAt =
    readBoundedString(raw.updatedAt, 64, new Date().toISOString()) ??
    new Date().toISOString();
  return {
    id: 'default',
    totalFieldRuns: readBoundedInt(raw.totalFieldRuns, 0, MAX_WALLET_VALUE, 0),
    totalBossRuns: readBoundedInt(raw.totalBossRuns, 0, MAX_WALLET_VALUE, 0),
    totalWaveplatesSpent: readBoundedInt(
      raw.totalWaveplatesSpent,
      0,
      MAX_WALLET_VALUE,
      0
    ),
    totalEchoesRolled: readBoundedInt(
      raw.totalEchoesRolled,
      0,
      MAX_WALLET_VALUE,
      0
    ),
    totalEchoesKept: readBoundedInt(
      raw.totalEchoesKept,
      0,
      MAX_WALLET_VALUE,
      0
    ),
    updatedAt,
  };
}

function sanitizeTacetKeptEcho(raw: unknown): RolledEchoRecord | null {
  if (!isObject(raw)) return null;
  const id = readBoundedString(raw.id, 128, '');
  if (!id) return null;
  const echoId = readBoundedString(raw.echoId, 64, '');
  if (!echoId) return null;
  const echoSlug = readBoundedString(raw.echoSlug, 128, '');
  if (!echoSlug) return null;
  const echoName = readBoundedString(raw.echoName, 128, '');
  if (!echoName) return null;
  const echoIconUrl = readBoundedString(raw.echoIconUrl, 512, '') ?? '';
  if (raw.cost !== 1 && raw.cost !== 3 && raw.cost !== 4) return null;
  const sonataId = readBoundedString(raw.sonataId, 128, '');
  if (!sonataId) return null;
  const sourceKind = VALID_TACET_SOURCE_KINDS.find((k) => k === raw.sourceKind);
  if (!sourceKind) return null;
  const sourceId = readBoundedString(raw.sourceId, 128, '');
  if (!sourceId) return null;
  const sourceLabel = readBoundedString(raw.sourceLabel, 160, '');
  if (!sourceLabel) return null;
  const mainStat = sanitizeRolledEchoStat(raw.mainStat);
  if (!mainStat) return null;
  const fixedStat = sanitizeRolledEchoStat(raw.fixedStat);
  if (!fixedStat) return null;
  const substats = mapBounded(raw.substats, 5, sanitizeRolledEchoStat);
  if (substats.length === 0) return null;
  const rolledAt =
    readBoundedString(raw.rolledAt, 64, new Date().toISOString()) ??
    new Date().toISOString();

  return {
    id,
    echoId,
    echoSlug,
    echoName,
    echoIconUrl,
    cost: raw.cost,
    rarity: 5,
    level: 25,
    sonataId,
    sourceKind,
    sourceId,
    sourceLabel,
    mainStat,
    fixedStat,
    substats,
    rolledAt,
  };
}

export async function buildUserBackupPayload(): Promise<UserBackupPayload> {
  const [
    collectedPins,
    customPins,
    customRoutes,
    conveneState,
    conveneHistory,
    conveneInventory,
    tacetState,
    tacetKeptEchoes,
  ] = await Promise.all([
    db.collectedPins.toArray(),
    db.customPins.toArray(),
    db.customRoutes.toArray(),
    db.conveneState.toArray(),
    db.conveneHistory.toArray(),
    db.conveneInventory.toArray(),
    db.tacetState.toArray(),
    db.tacetKeptEchoes.toArray(),
  ]);

  return {
    backupVersion: 4,
    exportedAt: new Date().toISOString(),
    collectedPins,
    customPins,
    customRoutes,
    conveneState,
    conveneHistory,
    conveneInventory,
    tacetState,
    tacetKeptEchoes,
  };
}

export async function exportUserBackup(): Promise<UserBackupPayload> {
  const payload = await buildUserBackupPayload();
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const datePart = payload.exportedAt.slice(0, 10);
  a.href = url;
  a.download = `woowa-backup-${datePart}.json`;
  a.click();
  URL.revokeObjectURL(url);
  return payload;
}

export function validateBackupPayload(raw: unknown): UserBackupPayload {
  if (!isObject(raw)) {
    throw new Error('Backup file must be a JSON object.');
  }
  if (
    raw.backupVersion !== 1 &&
    raw.backupVersion !== 2 &&
    raw.backupVersion !== 3 &&
    raw.backupVersion !== 4
  ) {
    throw new Error('Unsupported backupVersion (expected 1, 2, 3, or 4).');
  }

  return {
    backupVersion: raw.backupVersion,
    exportedAt:
      readBoundedString(raw.exportedAt, 64, new Date().toISOString()) ??
      new Date().toISOString(),
    collectedPins: mapBounded(
      raw.collectedPins,
      MAX_COLLECTED_PINS,
      sanitizeCollectedPin
    ),
    customPins: mapBounded(raw.customPins, MAX_CUSTOM_PINS, sanitizeCustomPin),
    customRoutes: mapBounded(
      raw.customRoutes,
      MAX_CUSTOM_ROUTES,
      sanitizeCustomRoute
    ),
    conveneState: mapBounded(
      raw.conveneState,
      MAX_CONVENE_STATE,
      sanitizeConveneStateRecord
    ),
    conveneHistory: mapBounded(
      raw.conveneHistory,
      MAX_CONVENE_HISTORY,
      sanitizeConvenePullRecord
    ),
    conveneInventory: mapBounded(
      raw.conveneInventory,
      MAX_CONVENE_INVENTORY,
      sanitizeConveneInventoryItem
    ),
    tacetState: mapBounded(
      raw.tacetState,
      MAX_TACET_STATE,
      sanitizeTacetStateRecord
    ),
    tacetKeptEchoes: mapBounded(
      raw.tacetKeptEchoes,
      MAX_TACET_KEPT_ECHOES,
      sanitizeTacetKeptEcho
    ),
  };
}

export async function importUserBackup(
  jsonText: string,
  mode: 'merge' | 'replace'
): Promise<{
  collectedPins: number;
  customPins: number;
  customRoutes: number;
  convenePulls: number;
  conveneItems: number;
  tacetKeptEchoes: number;
}> {
  if (jsonText.length > MAX_BACKUP_JSON_BYTES) {
    throw new Error('Backup file exceeds maximum allowed size (10 MB).');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Invalid JSON syntax in backup file.');
  }

  const payload = validateBackupPayload(parsed);

  await db.transaction(
    'rw',
    [
      db.collectedPins,
      db.customPins,
      db.customRoutes,
      db.conveneState,
      db.conveneHistory,
      db.conveneInventory,
      db.tacetState,
      db.tacetKeptEchoes,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.collectedPins.clear(),
          db.customPins.clear(),
          db.customRoutes.clear(),
          db.conveneState.clear(),
          db.conveneHistory.clear(),
          db.conveneInventory.clear(),
          db.tacetState.clear(),
          db.tacetKeptEchoes.clear(),
        ]);
      }

      await Promise.all([
        db.collectedPins.bulkPut(payload.collectedPins),
        db.customPins.bulkPut(payload.customPins),
        db.customRoutes.bulkPut(payload.customRoutes),
        db.conveneState.bulkPut(payload.conveneState ?? []),
        db.conveneHistory.bulkPut(payload.conveneHistory ?? []),
        db.conveneInventory.bulkPut(payload.conveneInventory ?? []),
        db.tacetState.bulkPut(payload.tacetState ?? []),
        db.tacetKeptEchoes.bulkPut(payload.tacetKeptEchoes ?? []),
      ]);
    }
  );

  return {
    collectedPins: payload.collectedPins.length,
    customPins: payload.customPins.length,
    customRoutes: payload.customRoutes.length,
    convenePulls: payload.conveneHistory?.length ?? 0,
    conveneItems: payload.conveneInventory?.length ?? 0,
    tacetKeptEchoes: payload.tacetKeptEchoes?.length ?? 0,
  };
}

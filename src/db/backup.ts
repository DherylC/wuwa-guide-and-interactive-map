import type {
  CollectedPin,
  CustomPin,
  CustomRoute,
  UserBackupPayload,
  UserBuild,
  UserRotation,
} from '../types/user.ts';
import { db } from './schema.ts';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function buildUserBackupPayload(): Promise<UserBackupPayload> {
  const [userBuilds, userRotations, collectedPins, customPins, customRoutes] =
    await Promise.all([
      db.userBuilds.toArray(),
      db.userRotations.toArray(),
      db.collectedPins.toArray(),
      db.customPins.toArray(),
      db.customRoutes.toArray(),
    ]);

  return {
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    userBuilds,
    userRotations,
    collectedPins,
    customPins,
    customRoutes,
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
  if (raw.backupVersion !== 1) {
    throw new Error('Unsupported backupVersion (expected 1).');
  }

  const userBuilds = Array.isArray(raw.userBuilds)
    ? raw.userBuilds.filter(
        (b): b is UserBuild =>
          isObject(b) &&
          typeof b.id === 'string' &&
          typeof b.resonatorId === 'string' &&
          typeof b.name === 'string'
      )
    : [];

  const userRotations = Array.isArray(raw.userRotations)
    ? raw.userRotations.filter(
        (r): r is UserRotation =>
          isObject(r) &&
          typeof r.id === 'string' &&
          typeof r.resonatorId === 'string' &&
          typeof r.name === 'string'
      )
    : [];

  const collectedPins = Array.isArray(raw.collectedPins)
    ? raw.collectedPins.filter(
        (p): p is CollectedPin =>
          isObject(p) && typeof p.pinId === 'string'
      )
    : [];

  const customPins = Array.isArray(raw.customPins)
    ? raw.customPins.filter(
        (p): p is CustomPin =>
          isObject(p) &&
          typeof p.id === 'string' &&
          typeof p.x === 'number' &&
          typeof p.y === 'number'
      )
    : [];

  const customRoutes = Array.isArray(raw.customRoutes)
    ? raw.customRoutes.filter(
        (r): r is CustomRoute =>
          isObject(r) &&
          typeof r.id === 'string' &&
          Array.isArray(r.points)
      )
    : [];

  return {
    backupVersion: 1,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : new Date().toISOString(),
    userBuilds,
    userRotations,
    collectedPins,
    customPins,
    customRoutes,
  };
}

export async function importUserBackup(
  jsonText: string,
  mode: 'merge' | 'replace'
): Promise<{
  builds: number;
  rotations: number;
  collectedPins: number;
  customPins: number;
  customRoutes: number;
}> {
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
      db.userBuilds,
      db.userRotations,
      db.collectedPins,
      db.customPins,
      db.customRoutes,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.userBuilds.clear(),
          db.userRotations.clear(),
          db.collectedPins.clear(),
          db.customPins.clear(),
          db.customRoutes.clear(),
        ]);
      }

      await Promise.all([
        db.userBuilds.bulkPut(payload.userBuilds),
        db.userRotations.bulkPut(payload.userRotations),
        db.collectedPins.bulkPut(payload.collectedPins),
        db.customPins.bulkPut(payload.customPins),
        db.customRoutes.bulkPut(payload.customRoutes),
      ]);
    }
  );

  return {
    builds: payload.userBuilds.length,
    rotations: payload.userRotations.length,
    collectedPins: payload.collectedPins.length,
    customPins: payload.customPins.length,
    customRoutes: payload.customRoutes.length,
  };
}

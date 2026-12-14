import type {
  EchoSetupPattern,
  RotationActionType,
  UserBuild,
  UserRotation,
} from '../types/user.ts';

function toBase64Url(jsonText: string): string {
  const bytes = new TextEncoder().encode(jsonText);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

const VALID_ACTIONS = new Set<RotationActionType>([
  'Intro',
  'Basic',
  'Heavy',
  'Skill',
  'Forte',
  'Liberation',
  'Echo',
  'Outro',
  'Swap',
]);

export function encodeBuildShare(build: UserBuild): string {
  const payload = {
    v: 1,
    resonatorId: build.resonatorId,
    name: build.name.slice(0, 80),
    weaponId: build.weaponId,
    weaponRefinement: build.weaponRefinement,
    sonataSetId: build.sonataSetId,
    secondarySonataSetId: build.secondarySonataSetId,
    echoPattern: build.echoPattern,
    echoSlots: build.echoSlots.slice(0, 5),
    substatPriority: build.substatPriority.slice(0, 6),
    targetStats: build.targetStats,
    notes: build.notes.slice(0, 400),
  };
  return `b.${toBase64Url(JSON.stringify(payload))}`;
}

export function encodeRotationShare(rotation: UserRotation): string {
  const payload = {
    v: 1,
    resonatorId: rotation.resonatorId,
    name: rotation.name.slice(0, 80),
    teamResonatorIds: rotation.teamResonatorIds.slice(0, 3),
    cycleDurationSeconds: rotation.cycleDurationSeconds,
    steps: rotation.steps.slice(0, 24),
    notes: rotation.notes.slice(0, 400),
  };
  return `r.${toBase64Url(JSON.stringify(payload))}`;
}

export type DecodedSharePayload =
  | { kind: 'build'; data: Omit<UserBuild, 'id' | 'createdAt' | 'updatedAt'> }
  | { kind: 'rotation'; data: Omit<UserRotation, 'id' | 'createdAt' | 'updatedAt'> };

export function decodeShareParam(param: string | null): DecodedSharePayload | null {
  if (!param || param.length > 8192) return null;

  if (param.startsWith('b.')) {
    const raw = fromBase64Url(param.slice(2));
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isObject(parsed) || parsed.v !== 1) return null;
      if (typeof parsed.resonatorId !== 'string' || typeof parsed.name !== 'string') return null;
      const pattern: EchoSetupPattern =
        parsed.echoPattern === '4-4-1-1-1' ? '4-4-1-1-1' : '4-3-3-1-1';
      const refNum = Number(parsed.weaponRefinement);
      const weaponRefinement = (
        refNum >= 1 && refNum <= 5 ? Math.round(refNum) : 1
      ) as 1 | 2 | 3 | 4 | 5;
      const slots = Array.isArray(parsed.echoSlots)
        ? parsed.echoSlots
            .filter(isObject)
            .slice(0, 5)
            .map((s, idx) => ({
              slotIndex: typeof s.slotIndex === 'number' ? s.slotIndex : idx,
              cost: (s.cost === 4 || s.cost === 3 || s.cost === 1 ? s.cost : 1) as 1 | 3 | 4,
              echoId: typeof s.echoId === 'string' ? s.echoId : undefined,
              mainStat: typeof s.mainStat === 'string' ? s.mainStat : 'ATK%',
            }))
        : [];
      const substats = Array.isArray(parsed.substatPriority)
        ? parsed.substatPriority.filter((x): x is string => typeof x === 'string').slice(0, 6)
        : [];
      const ts = isObject(parsed.targetStats) ? parsed.targetStats : {};
      return {
        kind: 'build',
        data: {
          resonatorId: parsed.resonatorId,
          name: parsed.name.slice(0, 80),
          weaponId: typeof parsed.weaponId === 'string' ? parsed.weaponId : '',
          weaponRefinement,
          sonataSetId: typeof parsed.sonataSetId === 'string' ? parsed.sonataSetId : '',
          secondarySonataSetId:
            typeof parsed.secondarySonataSetId === 'string'
              ? parsed.secondarySonataSetId
              : undefined,
          echoPattern: pattern,
          echoSlots: slots,
          substatPriority: substats,
          targetStats: {
            atk: typeof ts.atk === 'string' ? ts.atk : undefined,
            critRate: typeof ts.critRate === 'string' ? ts.critRate : undefined,
            critDmg: typeof ts.critDmg === 'string' ? ts.critDmg : undefined,
            energyRegen: typeof ts.energyRegen === 'string' ? ts.energyRegen : undefined,
          },
          notes: typeof parsed.notes === 'string' ? parsed.notes.slice(0, 400) : '',
        },
      };
    } catch {
      return null;
    }
  }

  if (param.startsWith('r.')) {
    const raw = fromBase64Url(param.slice(2));
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isObject(parsed) || parsed.v !== 1) return null;
      if (typeof parsed.resonatorId !== 'string' || typeof parsed.name !== 'string') return null;
      const teamResonatorIds = Array.isArray(parsed.teamResonatorIds)
        ? parsed.teamResonatorIds.filter((x): x is string => typeof x === 'string').slice(0, 3)
        : [];
      const steps = Array.isArray(parsed.steps)
        ? parsed.steps
            .filter(isObject)
            .slice(0, 24)
            .map((step, idx) => {
              const rawAction = String(step.action ?? 'Skill') as RotationActionType;
              const action: RotationActionType = VALID_ACTIONS.has(rawAction) ? rawAction : 'Skill';
              return {
                id: typeof step.id === 'string' ? step.id : `step-${idx}`,
                resonatorId: typeof step.resonatorId === 'string' ? step.resonatorId : '',
                resonatorName:
                  typeof step.resonatorName === 'string' ? step.resonatorName : 'Resonator',
                action,
                label: typeof step.label === 'string' ? step.label.slice(0, 80) : action,
                concertoDelta:
                  typeof step.concertoDelta === 'number' ? step.concertoDelta : undefined,
                timingNote:
                  typeof step.timingNote === 'string' ? step.timingNote.slice(0, 80) : undefined,
              };
            })
        : [];

      return {
        kind: 'rotation',
        data: {
          resonatorId: parsed.resonatorId,
          name: parsed.name.slice(0, 80),
          teamResonatorIds,
          cycleDurationSeconds:
            typeof parsed.cycleDurationSeconds === 'number'
              ? parsed.cycleDurationSeconds
              : undefined,
          steps,
          notes: typeof parsed.notes === 'string' ? parsed.notes.slice(0, 400) : '',
        },
      };
    } catch {
      return null;
    }
  }

  return null;
}

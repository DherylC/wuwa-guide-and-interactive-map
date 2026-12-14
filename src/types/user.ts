export type EchoSetupPattern = '4-3-3-1-1' | '4-4-1-1-1';

export interface EchoSlotConfig {
  slotIndex: number;
  cost: 1 | 3 | 4;
  echoId?: string;
  mainStat: string;
}

export interface UserBuild {
  id: string;
  resonatorId: string;
  name: string;
  weaponId: string;
  weaponRefinement: 1 | 2 | 3 | 4 | 5;
  sonataSetId: string;
  secondarySonataSetId?: string;
  echoPattern: EchoSetupPattern;
  echoSlots: EchoSlotConfig[];
  substatPriority: string[];
  targetStats: {
    atk?: string;
    critRate?: string;
    critDmg?: string;
    energyRegen?: string;
  };
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type RotationActionType =
  | 'Intro'
  | 'Basic'
  | 'Heavy'
  | 'Skill'
  | 'Forte'
  | 'Liberation'
  | 'Echo'
  | 'Outro'
  | 'Swap';

export interface RotationStep {
  id: string;
  resonatorId: string;
  resonatorName: string;
  action: RotationActionType;
  label: string;
  concertoDelta?: number;
  timingNote?: string;
}

export interface UserRotation {
  id: string;
  resonatorId: string;
  name: string;
  teamResonatorIds: string[];
  cycleDurationSeconds?: number;
  steps: RotationStep[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CollectedPin {
  pinId: string;
  collectedAt: string;
}

export interface CustomPin {
  id: string;
  name: string;
  region: string;
  category: string;
  x: number;
  y: number;
  notes?: string;
  createdAt: string;
}

export interface CustomRoute {
  id: string;
  name: string;
  region: string;
  points: Array<{ x: number; y: number }>;
  color: string;
  visible: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserBackupPayload {
  backupVersion: 1;
  exportedAt: string;
  userBuilds: UserBuild[];
  userRotations: UserRotation[];
  collectedPins: CollectedPin[];
  customPins: CustomPin[];
  customRoutes: CustomRoute[];
}

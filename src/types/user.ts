import type {
  ConveneInventoryItem,
  ConvenePullRecord,
  ConveneStateRecord,
} from './convene.ts';
import type { RolledEchoRecord, TacetStateRecord } from './tacet.ts';

export type EchoSetupPattern = '4-3-3-1-1' | '4-4-1-1-1';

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
  backupVersion: 1 | 2 | 3 | 4;
  exportedAt: string;
  collectedPins: CollectedPin[];
  customPins: CustomPin[];
  customRoutes: CustomRoute[];
  conveneState?: ConveneStateRecord[];
  conveneHistory?: ConvenePullRecord[];
  conveneInventory?: ConveneInventoryItem[];
  tacetState?: TacetStateRecord[];
  tacetKeptEchoes?: RolledEchoRecord[];
}

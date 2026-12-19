export type TacetSourceKind =
  | 'tacet-field'
  | 'custom-sonata'
  | 'nightmare-nest'
  | 'td-nest'
  | 'boss';

export interface TacetFieldDef {
  id: string;
  name: string;
  region: string;
  sonataIds: readonly string[];
  echoSlugs?: readonly string[];
}

export interface TacetNestDef {
  id: string;
  name: string;
  region: string;
  sonataIds: readonly string[];
  echoSlugs?: readonly string[];
}

export interface RolledEchoStat {
  stat: string;
  value: string;
  numericValue: number;
  isPercent: boolean;
}

export interface RolledEchoRecord {
  id: string;
  echoId: string;
  echoSlug: string;
  echoName: string;
  echoIconUrl: string;
  cost: 1 | 3 | 4;
  rarity: 5;
  level: 25;
  sonataId: string;
  sourceKind: TacetSourceKind;
  sourceId: string;
  sourceLabel: string;
  mainStat: RolledEchoStat;
  fixedStat: RolledEchoStat;
  substats: RolledEchoStat[];
  rolledAt: string;
}

export interface TacetStateRecord {
  id: 'default';
  totalFieldRuns: number;
  totalBossRuns: number;
  totalWaveplatesSpent: number;
  totalEchoesRolled: number;
  totalEchoesKept: number;
  updatedAt: string;
}

export interface TacetCatalogData {
  key: 'current';
  fields: TacetFieldDef[];
  nightmareNests: TacetNestDef[];
  tdNests: TacetNestDef[];
  syncedAt: string;
  source: 'fandom-wiki' | 'fallback';
}

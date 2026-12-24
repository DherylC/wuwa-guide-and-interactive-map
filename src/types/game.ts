export type Attribute =
  | 'Aero'
  | 'Electro'
  | 'Fusion'
  | 'Glacio'
  | 'Havoc'
  | 'Spectro';

export type WeaponType =
  | 'Broadblade'
  | 'Gauntlets'
  | 'Pistols'
  | 'Rectifier'
  | 'Sword';

export type Rarity = 1 | 2 | 3 | 4 | 5;

export interface IconCatalog {
  key: 'current';
  attributes: Record<Attribute, string>;
  weaponTypes: Record<WeaponType, string>;
  stats: Record<string, string>;
  shellCreditIcon: string;
  expPotionIcon: string;
  energyCoreIcon: string;
}

export interface AscensionMaterial {
  itemId: string;
  name: string;
  iconUrl: string;
  rarity: Rarity;
  count: number;
}

export interface AscensionStage {
  rank: number;
  maxLevel: number;
  shellCredits: number;
  materials: AscensionMaterial[];
}

export interface ResonatorStatNode {
  id: string;
  title: string;
  description: string;
  statName?: string;
  statValue?: string;
  iconUrl?: string;
  materials: AscensionMaterial[];
}

export interface ResonatorTag {
  name: string;
  description?: string;
  iconUrl?: string;
  color?: string;
}

export interface ResonatorProfile {
  birthday?: string;
  country?: string;
  influence?: string;
  tags: ResonatorTag[];
}

export interface ResonatorLevelStats {
  level: number;
  hp: number;
  atk: number;
  def: number;
}

export interface WeaponLevelStats {
  level: number;
  baseAtk: number;
  substatValue: string;
}

export type ForteSkillCategory =
  | 'Basic Attack'
  | 'Resonance Skill'
  | 'Forte Circuit'
  | 'Resonance Liberation'
  | 'Intro Skill'
  | 'Outro Skill'
  | 'Tune Break';

export interface ForteMultiplierRow {
  label: string;
  /** Values indexed for Lv. 1 through Lv. 10 (length 10, or 1 if constant). */
  values: string[];
}

export interface SkillUpgradeCost {
  level: number;
  shellCredits: number;
  materials: AscensionMaterial[];
}

export interface ForteSkill {
  id: string;
  name: string;
  category: ForteSkillCategory;
  description: string;
  iconUrl?: string;
  multipliers: ForteMultiplierRow[];
  upgradeCosts?: SkillUpgradeCost[];
}

export interface InherentSkill {
  id: string;
  name: string;
  description: string;
  unlockRank: string;
  iconUrl?: string;
}

export interface ResonanceChain {
  sequence: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  description: string;
  iconUrl?: string;
}

export interface ResonatorBaseStats {
  hp: number;
  atk: number;
  def: number;
  critRate: number;
  critDmg: number;
  energyRegen: number;
  tuneBreakBoost?: number;
}

export interface ResonatorSkillBranch {
  id: string;
  name: string;
  iconUrl?: string;
  description: string;
  isDefault?: boolean;
}

export interface ResonatorComboInput {
  id: string;
  description: string;
  keyIcons: Array<{ keyName: string; iconUrl: string }>;
}

export interface ResonatorDossierBundle {
  id: string;
  forteImages: string[];
  combatSummary: string[];
  forteGuideSteps: string[];
  comboInputs: ResonatorComboInput[];
  skillBranches: ResonatorSkillBranch[];
  voiceActors: { en?: string; jp?: string; cn?: string; ko?: string };
  talentName?: string;
  evaluationReport?: { title: string; content: string };
  overclockReport?: { title: string; content: string };
  stories: Array<{ id: string; title: string; content: string }>;
  goods: Array<{ id: string; title: string; content: string; iconUrl?: string }>;
  voiceLines: Array<{ id: string; title: string; content: string }>;
  skins: Array<{
    id: string;
    name: string;
    subtitle?: string;
    description?: string;
    previewUrl?: string;
    iconUrl?: string;
  }>;
}

export interface ResonatorGalleryImage {
  label: string;
  url: string;
}

export interface Resonator {
  id: string;
  slug: string;
  name: string;
  title?: string;
  rarity: 4 | 5;
  attribute: Attribute;
  weaponType: WeaponType;
  iconUrl: string;
  portraitUrl: string;
  galleryImages?: ResonatorGalleryImage[];
  isBeta?: boolean;
  elementIconUrl?: string;
  weaponIconUrl?: string;
  description: string;
  profile?: ResonatorProfile;
  baseStats: ResonatorBaseStats;
  levelStats: ResonatorLevelStats[];
  ascensions: AscensionStage[];
  statNodes: ResonatorStatNode[];
  forteSkills: ForteSkill[];
  inherentSkills: InherentSkill[];
  resonanceChains: ResonanceChain[];
}

export interface Weapon {
  id: string;
  slug: string;
  name: string;
  rarity: Rarity;
  weaponType: WeaponType;
  iconUrl: string;
  splashUrl?: string;
  isBeta?: boolean;
  weaponIconUrl?: string;
  substatIconUrl?: string;
  description: string;
  baseAtk: number;
  substatName: string;
  substatValue: string;
  levelStats: WeaponLevelStats[];
  ascensions: AscensionStage[];
  passiveName: string;
  passiveDescription: string;
  refinementValues: string[][];
}

export interface Echo {
  id: string;
  slug: string;
  name: string;
  cost: 1 | 3 | 4;
  rarityMax: Rarity;
  iconUrl: string;
  isBeta?: boolean;
  sonataIds: string[];
  skillDescription: string;
  /** Template string with {0}, {1} placeholders when Encore exposes rarity scaling */
  skillTemplate?: string;
  /** 5 rarity rows (1★/2★/3★/4★/5★) matching {0}, {1}... in skillTemplate */
  skillRarityValues?: string[][];
  cooldownSeconds?: number;
}

export interface SonataSet {
  id: string;
  name: string;
  iconUrl?: string;
  twoPieceEffect: string;
  threePieceEffect?: string;
  fivePieceEffect: string;
  accentColor?: string;
  isBeta?: boolean;
}

export interface MonsterResistance {
  name: string;
  valuePercent: number;
  iconUrl?: string;
}

export interface MonsterLevelStats {
  level: number;
  hp: number;
  atk: number;
  def: number;
  hardness: number;
  rage: number;
}

/** Compact tuple [hp, atk, def, hardness, rage] for levels 1..120 (index = level - 1) */
export type MonsterCurveTuple = [number, number, number, number, number];

export interface Monster {
  id: string;
  slug: string;
  name: string;
  rarityLabel: string;
  rarityId: number;
  elementName: string;
  elementIconUrl?: string;
  iconUrl: string;
  isBeta?: boolean;
  description?: string;
  resistances: MonsterResistance[];
  levelStats: MonsterLevelStats[];
  levelCurve?: MonsterCurveTuple[];
}

export interface GameItem {
  id: string;
  slug: string;
  name: string;
  rarity: Rarity;
  typeId: number;
  typeName: string;
  iconUrl: string;
  isBeta?: boolean;
  description?: string;
  bgDescription?: string;
  access?: string[];
}

export interface ArchiveAchievementItem {
  id: string;
  groupId: string;
  level: number;
  name: string;
  desc: string;
  hidden: boolean;
  rewards: AscensionMaterial[];
}

export interface ArchiveAchievementCategoryBundle {
  id: string;
  name: string;
  iconUrl?: string;
  groups: Array<{
    id: string;
    name: string;
    iconUrl?: string;
    achievements: ArchiveAchievementItem[];
  }>;
}

export interface ArchiveToaMonster {
  id: string;
  name: string;
  iconUrl: string;
  rarityDesc: string;
  attributes: Array<{ name: string; iconUrl?: string }>;
  level?: number;
  hp?: number;
  atk?: number;
  def?: number;
}

export interface ArchiveToaSeasonBundle {
  id: string;
  name: string;
  areas: Array<{
    areaNum: number;
    areaName: string;
    floors: Array<{
      floor: number;
      cost: number;
      difficulty: number;
      buffs: Array<{ desc: string; iconUrl?: string }>;
      targets: Array<{ score: number; desc: string }>;
      monsters: ArchiveToaMonster[];
    }>;
  }>;
}

export interface ArchiveWhiwaSeasonBundle {
  season: number;
  name: string;
  stageGroups: Array<{ id: number; name: string }>;
  buffItems: Array<{
    id: string;
    itemId: string;
    name: string;
    iconUrl: string;
    rarity: Rarity;
    desc?: string;
  }>;
  levels: Array<{
    id: number;
    title: string;
    desc: string;
    endless: boolean;
    passScore: number;
    targetScores: number[];
    scoreStages: string[];
    stages: Array<{
      instId: number;
      dungeonDesc: string;
      monsters: Array<{
        id: string;
        name: string;
        iconUrl: string;
        attributeName: string;
        attributeIconUrl?: string;
      }>;
    }>;
  }>;
}

export interface ArchiveDpMatrixBundle {
  season: number;
  name: string;
  seasonName: string;
  endVersion: string;
  levels: Array<{
    id: number;
    name: string;
    teamLimit: number;
    buffs: Array<{ id: string; name: string; desc: string; iconUrl?: string }>;
    waves: Array<{
      round: number;
      wave: number;
      monsterLevel: number;
      monsterId: string;
      iconUrl?: string;
      killScore: number;
    }>;
  }>;
  roles: Array<{
    id: string;
    name: string;
    rarity: Rarity;
    iconUrl: string;
    enhanceDesc?: string;
  }>;
}

export interface ArchiveFotgCycleBundle {
  id: string;
  cycleName: string;
  start?: string;
  finish?: string;
  scoreRate?: number;
  baseScore?: number;
  maxScore?: number;
  buffDesc?: string;
  buffIconUrl?: string;
  bgUrl?: string;
  featuredRoles: Array<{
    id: string;
    name: string;
    rarity: Rarity;
    iconUrl: string;
    attributeIconUrl?: string;
  }>;
}

export interface ArchiveFotgBuff {
  id: string;
  name: string;
  quality: Rarity;
  iconUrl?: string;
  desc: string;
  buffType: number;
}

export interface ArchiveAreaBundle {
  id: string;
  title: string;
  countryTitle: string;
  countryIconUrl?: string;
  countryLogoUrl?: string;
  reports: Array<{
    id: string;
    stage: number;
    unlock: number;
    title: string;
    lockText?: string;
    picUrl?: string;
    content: string;
  }>;
}

export interface ArchiveStoryBundle {
  id: string;
  name: string;
  description: string;
  questDesc: string;
  areaIconUrl?: string;
  chapters: Array<{
    title?: string;
    dialogues?: Array<{
      id: number;
      speaker: string;
      text: string;
      options: string[];
    }>;
  }>;
}

export interface ArchivePhoneChatSummary {
  id: string;
  name: string;
  iconUrl: string;
  isGroupChat: boolean;
  peopleNum: number;
  desc?: string;
  isBeta?: boolean;
}

export interface ArchivePhoneChatBundle {
  id: string;
  name: string;
  messages: Array<{
    id: number;
    speaker: string;
    text: string;
    headIconUrl?: string;
    emojiName?: string;
    emojiIconUrl?: string;
    attachmentUrl?: string;
    options?: string[];
  }>;
}

export interface ArchiveLoadingScreen {
  id: string;
  imageUrl: string;
  title: string;
  description: string;
  tips: Array<{ title: string; text: string }>;
  isBeta?: boolean;
}

export interface ArchiveData {
  key: 'current';
  namecards: Array<{ id: string; name: string; iconUrl: string; cardUrl: string; isBeta?: boolean }>;
  titles: Array<{ id: string; name: string; bgIconUrl?: string; quality: number; isBeta?: boolean }>;
  terms: Array<{ id: string; title: string; description: string; isBeta?: boolean }>;
  stories: Array<{
    typeId: string;
    typeName: string;
    count: number;
    groups: Array<{ name: string; stories: Array<{ id: string; name: string }> }>;
  }>;
  achievements: Array<{
    id: string;
    name: string;
    iconUrl?: string;
    achievementCount?: number;
    groups: Array<{
      id: string;
      name: string;
      iconUrl?: string;
      achievementCount?: number;
    }>;
  }>;
  infoEntries: Array<{ id: string; title: string; text: string; pictures?: string[]; isBeta?: boolean }>;
  phoneChats?: ArchivePhoneChatSummary[];
  fotgBuffCount?: number;
  loadingScreenCount?: number;
  releaseLoadingScreenCount?: number;
  explorationCountries?: Array<{
    id: string;
    title: string;
    desc: string;
    iconUrl?: string;
    logoUrl?: string;
    areas: Array<{ areaId: string; title: string; level: number }>;
  }>;
  endgame: {
    toaSeasons: Array<{ id: string; name: string; areas: number; isBeta?: boolean }>;
    whiwaSeasons: Array<{ season: number; name: string; isBeta?: boolean }>;
    fotgCycles: Array<{ id: string; start: string; finish: string; current: boolean; isBeta?: boolean }>;
    dpMatrixCycles: Array<{ season: number; name: string; levelNames: string[]; isBeta?: boolean }>;
    areas: Array<{ id: string; title: string; desc: string }>;
  };
}

export type SolarisRegion =
  | 'Jinzhou'
  | 'Desorock Highland'
  | 'Norfall Barrens'
  | 'Port City of Guixu'
  | 'Dim Forest'
  | 'Whining Aix Mire'
  | 'Mt. Firmament';

export type MapPinCategory =
  | 'Resonance Nexus'
  | 'Resonance Beacon'
  | 'Sonance Casket'
  | 'Tacet Field'
  | 'Boss Challenge'
  | 'Supply Chest'
  | 'Viewpoint';

export interface MapPin {
  id: string;
  name: string;
  region: SolarisRegion;
  category: MapPinCategory;
  x: number;
  y: number;
  description?: string;
}

export interface WorldMapCoords {
  mapSize: number;
  mapStartX: number;
  mapStartY: number;
  xOffset?: number;
  yOffset?: number;
}

export interface WorldMapConfig {
  id: string;
  name: string;
  group: string;
  tileUrl: string;
  tileScheme?: 'standard' | 'appsample-tms';
  tileZoomOffset?: number;
  center: [number, number];
  zoom: number;
  minZoom: number;
  maxZoom: number;
  coords: WorldMapCoords;
  markerCount: number;
  dataPath: string;
}

export interface WorldMapCategory {
  id: string;
  title: string;
  iconUrl: string;
  count: number;
  group: string;
}

export interface WorldMapMarker {
  id: string;
  mapId: string;
  categoryId: string;
  title: string;
  categoryGroup: string;
  iconUrl: string;
  lat: number;
  lng: number;
  rawX: number;
  rawY: number;
  cost?: number;
}

export interface WorldMapBundle {
  mapId: string;
  categories: WorldMapCategory[];
  markers: WorldMapMarker[];
}

export interface DataManifest {
  schemaVersion: 9;
  gameVersion: string;
  syncedAt: string;
  source: 'encore' | 'hybrid' | 'fallback';
  contentHash: string;
  counts: {
    resonators: number;
    weapons: number;
    echoes: number;
    sonataSets: number;
    monsters: number;
    items: number;
    worldMaps: number;
    mapPins: number;
    archiveEntries: number;
    conveneBanners?: number;
    characterBuilds?: number;
    tacetFields?: number;
    nightmareNests?: number;
    tdNests?: number;
  };
}

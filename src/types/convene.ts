export type ConvenePoolType =
  | 'featured-resonator'
  | 'featured-weapon'
  | 'standard-resonator'
  | 'standard-weapon';

export type ConveneBannerCategory =
  | ConvenePoolType
  | 'anniversary-resonator'
  | 'anniversary-weapon';

export type ConveneMode = 'sandbox' | 'budget';

export type ConveneTideKey = 'radiantTides' | 'forgingTides' | 'lustrousTides';

export interface ConveneBannerRecord {
  id: string;
  title: string;
  version: string;
  phase: number;
  startDate: string;
  endDate: string;
  category: ConveneBannerCategory;
  poolType: ConvenePoolType;
  isMultiChoice: boolean;
  bannerImageUrl: string;
  choiceBannerImages?: Record<string, string>;
  featuredFiveStarIds: string[];
  featuredFiveStarKind: 'resonator' | 'weapon';
  featuredFourStarIds: string[];
  featuredFourStarKind: 'resonator' | 'weapon';
  standardFiveStarIds: string[];
  offBannerFourStarResonatorIds: string[];
  offBannerFourStarWeaponIds: string[];
  threeStarWeaponIds: string[];
  isBeta?: boolean;
  sortOrder: number;
}

export interface ConvenePoolState {
  poolType: ConvenePoolType;
  pity5: number;
  pity4: number;
  guaranteed5: boolean;
  guaranteed4: boolean;
  totalPulls: number;
  fiveStarCount: number;
  fourStarCount: number;
  won5050Count: number;
  lost5050Count: number;
  selectedTargetId?: string;
  updatedAt: string;
}

export interface ConveneWalletState {
  astrites: number;
  radiantTides: number;
  forgingTides: number;
  lustrousTides: number;
  afterglowCoral: number;
  oscillatedCoral: number;
  spentAstrites: number;
  spentRadiantTides: number;
  spentForgingTides: number;
  spentLustrousTides: number;
  earnedAfterglowCoral: number;
  earnedOscillatedCoral: number;
}

export interface ConveneStateRecord {
  id: 'default';
  mode: ConveneMode;
  skipAnimation: boolean;
  wallet: ConveneWalletState;
  pools: Record<ConvenePoolType, ConvenePoolState>;
  updatedAt: string;
}

export interface ConvenePullRecord {
  id: string;
  pullNumber: number;
  poolType: ConvenePoolType;
  bannerId: string;
  bannerTitle: string;
  bannerVersion: string;
  itemId: string;
  itemKind: 'resonator' | 'weapon';
  itemName: string;
  rarity: 3 | 4 | 5;
  pityUsed: number;
  wasFeatured: boolean;
  wasGuaranteed: boolean;
  won5050?: boolean;
  afterglowCoral: number;
  oscillatedCoral: number;
  copyNumber: number;
  timestamp: string;
}

export interface ConveneInventoryItem {
  itemKey: string;
  itemId: string;
  itemKind: 'resonator' | 'weapon';
  rarity: 3 | 4 | 5;
  count: number;
  firstObtainedAt: string;
  lastObtainedAt: string;
}

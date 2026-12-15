import type { Attribute, Rarity, WeaponType } from '../types/game.ts';

export type TierColorKey = 'gray' | 'green' | 'blue' | 'purple' | 'yellow' | 'red';

export interface TierStyle {
  bar: string;
  borderHover: string;
  textHover: string;
  selectedCard: string;
  filterActive: string;
  filterHover: string;
  text: string;
}

export const TIER_STYLES: Record<TierColorKey, TierStyle> = {
  gray: {
    bar: 'bg-zinc-500',
    borderHover: 'hover:border-zinc-400/70',
    textHover: 'group-hover:text-zinc-200',
    selectedCard: 'border-zinc-400 ring-1 ring-zinc-400/40',
    filterActive: 'border-zinc-400/80 bg-zinc-500/20 text-zinc-100',
    filterHover: 'hover:border-zinc-500/60 hover:text-zinc-200',
    text: 'text-zinc-300',
  },
  green: {
    bar: 'bg-emerald-400',
    borderHover: 'hover:border-emerald-400/70',
    textHover: 'group-hover:text-emerald-300',
    selectedCard: 'border-emerald-400 ring-1 ring-emerald-400/40',
    filterActive: 'border-emerald-500/70 bg-emerald-500/20 text-emerald-200',
    filterHover: 'hover:border-emerald-500/50 hover:text-emerald-200',
    text: 'text-emerald-300',
  },
  blue: {
    bar: 'bg-sky-400',
    borderHover: 'hover:border-sky-400/70',
    textHover: 'group-hover:text-sky-300',
    selectedCard: 'border-sky-400 ring-1 ring-sky-400/40',
    filterActive: 'border-sky-500/70 bg-sky-500/20 text-sky-200',
    filterHover: 'hover:border-sky-500/50 hover:text-sky-200',
    text: 'text-sky-300',
  },
  purple: {
    bar: 'bg-purple-400',
    borderHover: 'hover:border-purple-400/70',
    textHover: 'group-hover:text-purple-300',
    selectedCard: 'border-purple-400 ring-1 ring-purple-400/40',
    filterActive: 'border-purple-500/70 bg-purple-500/20 text-purple-200',
    filterHover: 'hover:border-purple-500/50 hover:text-purple-200',
    text: 'text-purple-300',
  },
  yellow: {
    bar: 'bg-amber-400',
    borderHover: 'hover:border-amber-400/70',
    textHover: 'group-hover:text-amber-300',
    selectedCard: 'border-amber-400 ring-1 ring-amber-400/40',
    filterActive: 'border-amber-500/70 bg-amber-500/20 text-amber-200',
    filterHover: 'hover:border-amber-500/50 hover:text-amber-200',
    text: 'text-amber-300',
  },
  red: {
    bar: 'bg-rose-500',
    borderHover: 'hover:border-rose-500/70',
    textHover: 'group-hover:text-rose-300',
    selectedCard: 'border-rose-500 ring-1 ring-rose-500/40',
    filterActive: 'border-rose-500/70 bg-rose-500/20 text-rose-200',
    filterHover: 'hover:border-rose-500/50 hover:text-rose-200',
    text: 'text-rose-300',
  },
};

export function rarityToTier(rarity: Rarity): TierColorKey {
  if (rarity >= 5) return 'yellow';
  if (rarity === 4) return 'purple';
  if (rarity === 3) return 'blue';
  if (rarity === 2) return 'green';
  return 'gray';
}

export function monsterClassToTier(label: string, rarityId?: number): TierColorKey {
  const lower = label.toLowerCase();
  if (lower.includes('calamity') || (rarityId !== undefined && rarityId >= 4)) return 'red';
  if (lower.includes('overlord') || rarityId === 3) return 'yellow';
  if (lower.includes('elite') || rarityId === 2) return 'purple';
  return 'green';
}

export interface AttributeMeta {
  label: Attribute;
  textClass: string;
  borderClass: string;
  bgClass: string;
  filterActiveClass: string;
  dotColor: string;
  shaderColors: string[];
}

export const ATTRIBUTE_META: Record<Attribute, AttributeMeta> = {
  Aero: {
    label: 'Aero',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/35',
    bgClass: 'bg-emerald-500/10',
    filterActiveClass: 'border-emerald-500/70 bg-emerald-500/20 text-emerald-200',
    dotColor: '#34d399',
    shaderColors: ['#064e3b', '#10b981', '#0f766e', '#09090b'],
  },
  Electro: {
    label: 'Electro',
    textClass: 'text-purple-300',
    borderClass: 'border-purple-500/35',
    bgClass: 'bg-purple-500/10',
    filterActiveClass: 'border-purple-500/70 bg-purple-500/20 text-purple-200',
    dotColor: '#c084fc',
    shaderColors: ['#3b0764', '#9333ea', '#6d28d9', '#09090b'],
  },
  Fusion: {
    label: 'Fusion',
    textClass: 'text-orange-300',
    borderClass: 'border-orange-500/35',
    bgClass: 'bg-orange-500/10',
    filterActiveClass: 'border-orange-500/70 bg-orange-500/20 text-orange-200',
    dotColor: '#f97316',
    shaderColors: ['#431407', '#f97316', '#c2410c', '#09090b'],
  },
  Glacio: {
    label: 'Glacio',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-500/35',
    bgClass: 'bg-sky-500/10',
    filterActiveClass: 'border-sky-500/70 bg-sky-500/20 text-sky-200',
    dotColor: '#38bdf8',
    shaderColors: ['#0c4a6e', '#0284c7', '#0e7490', '#09090b'],
  },
  Havoc: {
    label: 'Havoc',
    textClass: 'text-fuchsia-300',
    borderClass: 'border-fuchsia-500/35',
    bgClass: 'bg-fuchsia-500/10',
    filterActiveClass: 'border-fuchsia-500/70 bg-fuchsia-500/20 text-fuchsia-200',
    dotColor: '#e879f9',
    shaderColors: ['#4a044e', '#a21caf', '#581c87', '#09090b'],
  },
  Spectro: {
    label: 'Spectro',
    textClass: 'text-yellow-300',
    borderClass: 'border-yellow-500/35',
    bgClass: 'bg-yellow-500/10',
    filterActiveClass: 'border-yellow-500/70 bg-yellow-500/20 text-yellow-200',
    dotColor: '#fde047',
    shaderColors: ['#422006', '#facc15', '#a16207', '#09090b'],
  },
};

export function attributeFilterActiveClass(name: string): string {
  const lower = name.trim().toLowerCase();
  for (const attr of Object.values(ATTRIBUTE_META)) {
    if (lower.includes(attr.label.toLowerCase())) {
      return attr.filterActiveClass;
    }
  }
  return 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100';
}

export const ALL_ATTRIBUTES: Attribute[] = [
  'Aero',
  'Electro',
  'Fusion',
  'Glacio',
  'Havoc',
  'Spectro',
];

export const ALL_WEAPON_TYPES: WeaponType[] = [
  'Broadblade',
  'Gauntlets',
  'Pistols',
  'Rectifier',
  'Sword',
];

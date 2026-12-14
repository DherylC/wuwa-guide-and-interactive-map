import type { Rarity } from '../types/game.ts';

export interface EchoMainStatRange {
  stat: string;
  maxByRarity: Record<2 | 3 | 4 | 5, string>;
}

export const ECHO_MAIN_STATS_BY_COST: Record<1 | 3 | 4, EchoMainStatRange[]> = {
  4: [
    { stat: 'Crit. Rate', maxByRarity: { 2: '7.5%', 3: '11.4%', 4: '16.5%', 5: '22.0%' } },
    { stat: 'Crit. DMG', maxByRarity: { 2: '15.0%', 3: '22.8%', 4: '33.0%', 5: '44.0%' } },
    { stat: 'ATK%', maxByRarity: { 2: '11.2%', 3: '17.1%', 4: '24.7%', 5: '33.0%' } },
    { stat: 'HP%', maxByRarity: { 2: '11.2%', 3: '17.1%', 4: '24.7%', 5: '33.0%' } },
    { stat: 'DEF%', maxByRarity: { 2: '14.2%', 3: '21.6%', 4: '31.3%', 5: '41.8%' } },
    { stat: 'Healing Bonus', maxByRarity: { 2: '9.0%', 3: '13.7%', 4: '19.8%', 5: '26.4%' } },
  ],
  3: [
    { stat: 'Attribute DMG%', maxByRarity: { 2: '10.2%', 3: '15.6%', 4: '22.5%', 5: '30.0%' } },
    { stat: 'Energy Regen%', maxByRarity: { 2: '10.9%', 3: '16.6%', 4: '24.0%', 5: '32.0%' } },
    { stat: 'ATK%', maxByRarity: { 2: '10.2%', 3: '15.6%', 4: '22.5%', 5: '30.0%' } },
    { stat: 'HP%', maxByRarity: { 2: '10.2%', 3: '15.6%', 4: '22.5%', 5: '30.0%' } },
    { stat: 'DEF%', maxByRarity: { 2: '12.9%', 3: '19.7%', 4: '28.5%', 5: '38.0%' } },
  ],
  1: [
    { stat: 'ATK%', maxByRarity: { 2: '6.1%', 3: '9.3%', 4: '13.5%', 5: '18.0%' } },
    { stat: 'HP%', maxByRarity: { 2: '7.7%', 3: '11.8%', 4: '17.1%', 5: '22.8%' } },
    { stat: 'DEF%', maxByRarity: { 2: '6.1%', 3: '9.3%', 4: '13.5%', 5: '18.0%' } },
  ],
};

export const ECHO_SUBSTAT_RANGES: Array<{ stat: string; min: string; max: string }> = [
  { stat: 'Crit. Rate', min: '6.3%', max: '10.5%' },
  { stat: 'Crit. DMG', min: '12.6%', max: '21.0%' },
  { stat: 'ATK%', min: '6.4%', max: '11.6%' },
  { stat: 'HP%', min: '6.4%', max: '11.6%' },
  { stat: 'DEF%', min: '8.1%', max: '14.7%' },
  { stat: 'Energy Regen', min: '6.8%', max: '12.4%' },
  { stat: 'Resonance Skill DMG', min: '6.4%', max: '11.6%' },
  { stat: 'Resonance Liberation DMG', min: '6.4%', max: '11.6%' },
  { stat: 'Basic Attack DMG', min: '6.4%', max: '11.6%' },
  { stat: 'Heavy Attack DMG', min: '6.4%', max: '11.6%' },
  { stat: 'Flat ATK', min: '30', max: '60' },
  { stat: 'Flat HP', min: '320', max: '580' },
  { stat: 'Flat DEF', min: '40', max: '70' },
];

export const ECHO_RARITY_LABELS: Record<2 | 3 | 4 | 5, string> = {
  2: '2★ Uncommon (Lv.10)',
  3: '3★ Rare (Lv.15)',
  4: '4★ Epic (Lv.20)',
  5: '5★ Legendary (Lv.25)',
};

export function clampEchoRarity(rarity: number): 2 | 3 | 4 | 5 {
  if (rarity <= 2) return 2;
  if (rarity === 3) return 3;
  if (rarity === 4) return 4;
  return 5;
}

export function rarityToMaxLevel(rarity: Rarity): number {
  if (rarity === 5) return 25;
  if (rarity === 4) return 20;
  if (rarity === 3) return 15;
  return 10;
}

import type {
  ArchiveData,
  Echo,
  GameItem,
  IconCatalog,
  MapPin,
  Monster,
  Resonator,
  SonataSet,
  Weapon,
} from '../src/types/game.ts';

export const FALLBACK_ICONS: IconCatalog = {
  key: 'current',
  attributes: {
    Aero: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconElementRound/T_IconElementWind1_UI.webp',
    Electro: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconElementRound/T_IconElementThunder1_UI.webp',
    Fusion: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconElementRound/T_IconElementFire1_UI.webp',
    Glacio: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconElementRound/T_IconElementIce1_UI.webp',
    Havoc: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconElementRound/T_IconElementDark1_UI.webp',
    Spectro: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconElementRound/T_IconElementLight1_UI.webp',
  },
  weaponTypes: {
    Broadblade: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Atlas/SkillIcon/SkillIconNor/SP_IconNorSword.webp',
    Gauntlets: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Atlas/SkillIcon/SkillIconNor/SP_IconNorFist.webp',
    Pistols: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Atlas/SkillIcon/SkillIconNor/SP_IconNorGun.webp',
    Rectifier: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Atlas/SkillIcon/SkillIconNor/SP_IconNorMagic.webp',
    Sword: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Atlas/SkillIcon/SkillIconNor/SP_IconNorKnife.webp',
  },
  stats: {},
  shellCreditIcon: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconA/T_IconA_hsb_UI.webp',
  expPotionIcon: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconCook/T_IconCook_SP_04_UI.webp',
  energyCoreIcon: 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconWup/T_IconWup_Exp_4_UI.webp',
};

export const FALLBACK_SONATA_SETS: SonataSet[] = [
  {
    id: 'celestial-light',
    name: 'Celestial Light',
    twoPieceEffect: 'Spectro DMG +10%.',
    fivePieceEffect: 'Spectro DMG increases by 30% for 15s after releasing Intro Skill.',
  },
];

export const FALLBACK_RESONATORS: Resonator[] = [
  {
    id: '1304',
    slug: 'jinhsi',
    name: 'Jinhsi',
    title: 'Magistrate of Jinzhou',
    rarity: 5,
    attribute: 'Spectro',
    weaponType: 'Broadblade',
    iconUrl: '',
    portraitUrl: '',
    description: 'The young Magistrate of Jinzhou who resonates with Sentinel Jué.',
    baseStats: { hp: 10825, atk: 412, def: 1258, critRate: 5, critDmg: 150, energyRegen: 100, tuneBreakBoost: 0 },
    levelStats: [{ level: 90, hp: 10825, atk: 412, def: 1258 }],
    ascensions: [],
    statNodes: [],
    forteSkills: [],
    inherentSkills: [],
    resonanceChains: [],
  },
];

export const FALLBACK_WEAPONS: Weapon[] = [];
export const FALLBACK_ECHOES: Echo[] = [];
export const FALLBACK_MONSTERS: Monster[] = [];
export const FALLBACK_ITEMS: GameItem[] = [];

export const FALLBACK_ARCHIVE: ArchiveData = {
  key: 'current',
  namecards: [],
  titles: [],
  terms: [],
  stories: [],
  achievements: [],
  infoEntries: [],
  phoneChats: [],
  fotgBuffCount: 0,
  loadingScreenCount: 0,
  explorationCountries: [],
  endgame: {
    toaSeasons: [],
    whiwaSeasons: [],
    fotgCycles: [],
    dpMatrixCycles: [],
    areas: [],
  },
};

/**
 * Coordinates calibrated directly against the DotGG Solaris-3 tile pyramid
 * (bounds: x in [0, 256], y in [0, 224], plotted in Leaflet CRS.Simple at [-y, x]).
 */
export const SOLARIS_MAP_PINS: MapPin[] = [
  // Jinzhou & Central Plains (x: 62..108, y: 80..126)
  { id: 'pin-jz-nexus-city', name: 'Jinzhou Central Resonance Nexus', region: 'Jinzhou', category: 'Resonance Nexus', x: 80.5, y: 97.5, description: 'Primary city hub and Synthesizer plaza.' },
  { id: 'pin-jz-beacon-west', name: 'Jinzhou Western Gate Beacon', region: 'Jinzhou', category: 'Resonance Beacon', x: 74.0, y: 97.0, description: 'Western bridge overlook facing Central Plains.' },
  { id: 'pin-jz-beacon-plains', name: 'Central Plains North Beacon', region: 'Jinzhou', category: 'Resonance Beacon', x: 86.0, y: 86.0, description: 'Central Plains road junction.' },
  { id: 'pin-jz-boss-crownless', name: 'Crownless Arena (Central Plains)', region: 'Jinzhou', category: 'Boss Challenge', x: 77.5, y: 112.0, description: 'Overlord Class Cost-4 Echo (Havoc Eclipse).' },
  { id: 'pin-jz-boss-bellborne', name: 'Bell-Borne Geochelone Gorge', region: 'Jinzhou', category: 'Boss Challenge', x: 64.5, y: 87.5, description: 'Overlord Class Cost-4 Echo (Rejuvenating Glow / Moonlit Clouds).' },
  { id: 'pin-jz-tacet-central', name: 'Central Plains Tacet Field', region: 'Jinzhou', category: 'Tacet Field', x: 92.5, y: 103.5, description: 'Drops Celestial Light & Void Thunder Echoes.' },
  { id: 'pin-jz-casket-01', name: 'Magistrate Hall Eaves Casket', region: 'Jinzhou', category: 'Sonance Casket', x: 82.0, y: 95.5, description: 'Perched atop the central Jinzhou spire.' },
  { id: 'pin-jz-casket-02', name: 'Qichi Village Ruined Tower Casket', region: 'Jinzhou', category: 'Sonance Casket', x: 73.5, y: 110.5, description: 'Above the flooded watchtower in Qichi Village.' },
  { id: 'pin-jz-view-01', name: 'Viewpoint: Jinzhou Cityscape', region: 'Jinzhou', category: 'Viewpoint', x: 79.0, y: 100.5, description: 'Panoramic view of Jinzhou waterways.' },

  // Desorock Highland & Norfall Barrens (x: 68..148, y: 20..82)
  { id: 'pin-dh-nexus-desorock', name: 'Desorock Highland Nexus', region: 'Desorock Highland', category: 'Resonance Nexus', x: 84.0, y: 61.5, description: 'Highland plateau overlooking Gorges of Spirits.' },
  { id: 'pin-dh-beacon-gorges', name: 'Gorges of Spirits Beacon', region: 'Desorock Highland', category: 'Resonance Beacon', x: 68.5, y: 69.0, description: 'Canyon ridge beacon.' },
  { id: 'pin-dh-boss-lampy', name: 'Lampylumen Myriad Cavern', region: 'Desorock Highland', category: 'Boss Challenge', x: 46.5, y: 112.0, description: 'Overlord Cost-4 Glacio Echo inside Tiger’s Maw Mine.' },
  { id: 'pin-dh-tacet-stone', name: 'Huanglong Highland Tacet Field', region: 'Desorock Highland', category: 'Tacet Field', x: 76.0, y: 55.0, description: 'Highland Echo farming fissure.' },
  { id: 'pin-nb-nexus-norfall', name: 'Norfall Barrens Nexus', region: 'Norfall Barrens', category: 'Resonance Nexus', x: 119.5, y: 31.0, description: 'Northern frontier outpost near Tacetite spires.' },
  { id: 'pin-nb-boss-dreamless', name: 'Statue of the Crownless (Dreamless)', region: 'Norfall Barrens', category: 'Boss Challenge', x: 132.0, y: 27.5, description: 'Weekly Calamity Challenge for Jinhsi & Rover materials.' },
  { id: 'pin-nb-beacon-shore', name: 'Suspenders Rift Beacon', region: 'Norfall Barrens', category: 'Resonance Beacon', x: 110.5, y: 38.5, description: 'Northern volcanic fault beacon.' },
  { id: 'pin-nb-chest-01', name: 'Norfall Crater Supply Chest', region: 'Norfall Barrens', category: 'Supply Chest', x: 124.5, y: 34.0, description: 'Premium chest behind shattered Tacetite pillar.' },

  // Port City of Guixu (x: 34..72, y: 122..166)
  { id: 'pin-gx-nexus-port', name: 'Port City of Guixu Nexus', region: 'Port City of Guixu', category: 'Resonance Nexus', x: 45.0, y: 138.0, description: 'Sunken metropolitan Resonance Nexus.' },
  { id: 'pin-gx-boss-inferno', name: 'Inferno Rider Highway', region: 'Port City of Guixu', category: 'Boss Challenge', x: 41.0, y: 135.5, description: 'Overlord Cost-4 Echo (Molten Rift).' },
  { id: 'pin-gx-tacet-guixu', name: 'Sea of Flames Tacet Field', region: 'Port City of Guixu', category: 'Tacet Field', x: 52.0, y: 147.0, description: 'Drops Molten Rift & Freezing Frost Echoes.' },
  { id: 'pin-gx-casket-01', name: 'Guixu Overpass Casket', region: 'Port City of Guixu', category: 'Sonance Casket', x: 48.0, y: 132.0, description: 'Broken freeway arch.' },
  { id: 'pin-gx-view-01', name: 'Viewpoint: Sea of Flames', region: 'Port City of Guixu', category: 'Viewpoint', x: 43.0, y: 142.5, description: 'Overlooks the Incinero Petal basin.' },

  // Dim Forest & Wuming Bay (x: 68..126, y: 124..186)
  { id: 'pin-df-nexus-forest', name: 'Dim Forest Resonance Nexus', region: 'Dim Forest', category: 'Resonance Nexus', x: 89.5, y: 158.0, description: 'Central canopy nexus near the Giant Banyan.' },
  { id: 'pin-df-boss-beringal', name: 'Feilian Beringal Clearing', region: 'Dim Forest', category: 'Boss Challenge', x: 96.5, y: 164.0, description: 'Overlord Cost-4 Aero Echo (Sierra Gale).' },
  { id: 'pin-df-tacet-forest', name: 'Forbidden Forest Tacet Field', region: 'Dim Forest', category: 'Tacet Field', x: 81.0, y: 150.5, description: 'Drops Sierra Gale & Rejuvenating Glow Echoes.' },
  { id: 'pin-df-casket-01', name: 'Giant Banyan Root Casket', region: 'Dim Forest', category: 'Sonance Casket', x: 93.0, y: 160.5, description: 'Nested along the glowing upper bough.' },

  // Whining Aix's Mire (x: 96..148, y: 130..186)
  { id: 'pin-wa-nexus-mire', name: "Whining Aix's Mire Nexus", region: 'Whining Aix Mire', category: 'Resonance Nexus', x: 118.5, y: 152.5, description: 'Wetland Resonance Nexus.' },
  { id: 'pin-wa-boss-aix', name: 'Mourning Aix Nest', region: 'Whining Aix Mire', category: 'Boss Challenge', x: 127.5, y: 159.0, description: 'Overlord Cost-4 Spectro Echo (Celestial Light).' },
  { id: 'pin-wa-boss-mephis', name: 'Tempest Mephis Basin', region: 'Whining Aix Mire', category: 'Boss Challenge', x: 112.0, y: 144.0, description: 'Overlord Cost-4 Electro Echo (Void Thunder).' },
  { id: 'pin-wa-tacet-wuming', name: 'Wuming Bay Tacet Field', region: 'Whining Aix Mire', category: 'Tacet Field', x: 108.5, y: 167.5, description: 'Drops Havoc Eclipse & Moonlit Clouds Echoes.' },
  { id: 'pin-wa-chest-01', name: 'Courtof Savantae Ruins Chest', region: 'Whining Aix Mire', category: 'Supply Chest', x: 123.0, y: 147.0, description: 'Hidden behind laser puzzle door.' },

  // Mt. Firmament (x: 152..216, y: 140..192)
  { id: 'pin-mf-nexus-loong', name: "Loong's Crest Resonance Nexus", region: 'Mt. Firmament', category: 'Resonance Nexus', x: 185.0, y: 164.0, description: 'Central summit nexus on Mt. Firmament.' },
  { id: 'pin-mf-beacon-hongzhen', name: 'Hongzhen Village Beacon', region: 'Mt. Firmament', category: 'Resonance Beacon', x: 169.0, y: 153.5, description: 'Snowbound coastal village beacon.' },
  { id: 'pin-mf-boss-jue', name: 'Sentinel Jué Sanctum', region: 'Mt. Firmament', category: 'Boss Challenge', x: 194.5, y: 170.5, description: 'Weekly Calamity Challenge dropping Jué (Cost 4).' },
  { id: 'pin-mf-casket-01', name: 'Windchime Spire Bell', region: 'Mt. Firmament', category: 'Sonance Casket', x: 178.0, y: 159.0, description: 'Suspended beneath the frozen archway.' },
  { id: 'pin-mf-view-01', name: "Viewpoint: Loong's Gaze", region: 'Mt. Firmament', category: 'Viewpoint', x: 187.5, y: 167.0, description: 'Overlooks the coiled dragon peak.' },
];

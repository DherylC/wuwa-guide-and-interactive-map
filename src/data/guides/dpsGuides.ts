import type { CuratedGuide } from '../../types/guide.ts';

export const DPS_GUIDES: CuratedGuide[] = [
  {
    slug: 'jinhsi',
    resonatorName: 'Jinhsi',
    role: 'Spectro Main DPS (Resonance Skill Nuke)',
    summary:
      'Jinhsi converts Coordinated Attacks from teammates into Incandescence stacks, fueling Illuminous Epiphany for massive single-hit Resonance Skill bursts.',
    skillPriority: ['Forte Circuit', 'Resonance Liberation', 'Resonance Skill', 'Intro Skill', 'Basic Attack'],
    strengths: [
      'Highest single-window Resonance Skill burst when Incandescence reaches 40–50 stacks.',
      'Free Outro Unison trigger lets teammates cycle Concertos without delaying Jinhsi bursts.',
      'Aerial mobility in Incarnation avoids ground telegraphs.',
    ],
    tips: [
      'Always pair Jinhsi with a Coordinated Attack sub-DPS (Zhezhi, Yinlin, Yuanwu, or Verina) to stack Incandescence off-field.',
      'Cast Jué Echo Skill before firing Illuminous Epiphany to ensure the Skill DMG buff is active.',
      'Quick-swap out immediately after Illuminous Epiphany animation starts if Liberation is on cooldown.',
    ],
    builds: [
      {
        id: 'jinhsi-celestial-hypercarry',
        label: 'Celestial Skill Nuke (BiS)',
        archetype: 'Hypercarry',
        weaponName: 'Ages of Harvest',
        altWeaponNames: ['Verdant Summit', 'Autumntrace', 'Helios Cleaver'],
        sonataSetName: 'Celestial Light',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Jué',
        mainStats: {
          cost4: 'Crit. Rate / Crit. DMG',
          cost3: 'Spectro DMG% + ATK%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. Rate', 'Crit. DMG', 'Resonance Skill DMG', 'ATK%', 'Energy Regen'],
        targetStats: {
          atk: '2,200+',
          critRate: '70–80%',
          critDmg: '250%+',
          energyRegen: '120–130%',
        },
        notes: 'Use 4-4-1-1-1 (double Crit 4-cost) if running Ages of Harvest with high Spectro DMG buffs, or 4-3-3-1-1 with one Spectro DMG% and one ATK% 3-cost.',
      },
    ],
    rotations: [
      {
        id: 'jinhsi-zhezhi-shorekeeper',
        title: 'Standard Coordinated Burst Cycle',
        teamMembers: ['Jinhsi', 'Zhezhi', 'Shorekeeper'],
        cycleDurationSeconds: 24,
        summary: 'Shorekeeper opens Stellarealm, Zhezhi activates Coordinated Attacks, Jinhsi consumes Unison for double Epiphany windows.',
        steps: [
          { resonatorName: 'Shorekeeper', action: 'Skill', label: 'Skill + Basic Combo + Echo', concertoDelta: 55 },
          { resonatorName: 'Shorekeeper', action: 'Liberation', label: 'End Loop (Stellarealm)', concertoDelta: 45, timingNote: 'Full Concerto' },
          { resonatorName: 'Zhezhi', action: 'Intro', label: 'Intro -> Basic 3 -> Skill', concertoDelta: 45 },
          { resonatorName: 'Zhezhi', action: 'Liberation', label: 'Liberation + 3x Stroke of Genius + Echo', concertoDelta: 55, timingNote: 'Coordinated Attacks active' },
          { resonatorName: 'Jinhsi', action: 'Intro', label: 'Intro -> Skill (Incarnation) -> B4 -> Jué Echo', concertoDelta: 40 },
          { resonatorName: 'Jinhsi', action: 'Forte', label: 'Illuminous Epiphany + Liberation', concertoDelta: 60, timingNote: 'Triggers Unison Outro' },
        ],
      },
    ],
  },
  {
    slug: 'changli',
    resonatorName: 'Changli',
    role: 'Fusion Quick-Swap DPS / Sub-DPS',
    summary:
      'Changli weaves True Sight dashes and Enflamed stacks into animation-cancelable quick-swaps, buffing Fusion & Liberation DMG on Outro.',
    skillPriority: ['Forte Circuit', 'Resonance Skill', 'Resonance Liberation', 'Basic Attack', 'Intro Skill'],
    strengths: [
      'Long active frames on True Sight Conquest, Forte Flaming Sacrifice, and Liberation make her ideal for dual-DPS quick-swap.',
      'Outro grants +20% Fusion DMG and +25% Resonance Liberation DMG.',
    ],
    tips: [
      'Swap during True Sight: Conquest or Flaming Sacrifice Heavy Attack recovery to stack damage with a second DPS.',
      'Use Resonance Liberation right after consuming 4 Enflamed stacks so Liberation instantly refills 4 stacks for a back-to-back Forte.',
      'Inferno Rider Echo cast can be swap-canceled right after the final slam.',
    ],
    builds: [
      {
        id: 'changli-molten-quickswap',
        label: 'Molten Quick-Swap DPS',
        archetype: 'Quick-Swap / Hypercarry',
        weaponName: 'Blazing Brilliance',
        altWeaponNames: ['Emerald of Genesis', 'Lumingloss', 'Commando of Conviction'],
        sonataSetName: 'Molten Rift',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Nightmare: Inferno Rider',
        mainStats: {
          cost4: 'Crit. Rate / Crit. DMG',
          cost3: 'Fusion DMG% + Fusion DMG%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. Rate', 'Crit. DMG', 'Resonance Skill DMG', 'ATK%', 'Energy Regen'],
        targetStats: {
          atk: '2,150+',
          critRate: '70–78%',
          critDmg: '255%+',
          energyRegen: '120–130%',
        },
        notes: 'Emerald of Genesis is a strong F2P 5-star alternative; aim for ~125% ER for smooth every-rotation Liberation.',
      },
    ],
    rotations: [
      {
        id: 'changli-brant-verina',
        title: 'Dual-Fusion Quick-Swap',
        teamMembers: ['Changli', 'Brant', 'Verina'],
        cycleDurationSeconds: 25,
        summary: 'Verina buffs ATK, Changli builds True Sight stacks across quick-swaps, then chains Forte -> Liberation -> Forte.',
        steps: [
          { resonatorName: 'Changli', action: 'Skill', label: 'Skill (Tripartite Flames)', concertoDelta: 25, timingNote: 'Swap cancel during dash' },
          { resonatorName: 'Verina', action: 'Skill', label: 'Skill + Mid-air B3 + Liberation + Echo', concertoDelta: 100 },
          { resonatorName: 'Changli', action: 'Intro', label: 'Intro -> True Sight -> Skill -> True Sight', concertoDelta: 45 },
          { resonatorName: 'Changli', action: 'Forte', label: 'Flaming Sacrifice (4 stacks)', concertoDelta: 20 },
          { resonatorName: 'Changli', action: 'Liberation', label: 'Radiance of Fealty -> Flaming Sacrifice', concertoDelta: 35 },
          { resonatorName: 'Brant', action: 'Intro', label: 'Intro -> Aerial Combo + Anchor Forte', concertoDelta: 100 },
        ],
      },
    ],
  },
  {
    slug: 'camellya',
    resonatorName: 'Camellya',
    role: 'Havoc Main DPS (Basic Attack Hypercarry)',
    summary:
      'Camellya spins through Crimson Blossom and Budding Mode, dealing sustained AoE Basic Attack DMG while stacking Sweet Dream multipliers.',
    skillPriority: ['Forte Circuit', 'Basic Attack', 'Resonance Skill', 'Resonance Liberation', 'Intro Skill'],
    strengths: [
      'Exceptional AoE coverage and single-target Basic Attack scaling in Budding Mode.',
      'Seamless synergy with Sanhua (+38% Basic Attack DMG Outro).',
    ],
    tips: [
      'Consume Crimson Pistils down to 0 before triggering Ephemeral so Budding Mode gains the full Sweet Dream Basic Attack bonus.',
      'Hold Basic Attack in Blossom Mode for spinning AoE damage; tap Dodge when needed without breaking rhythm.',
      'Swap-cancel Nightmare: Crownless or Dreamless right before Outro.',
    ],
    builds: [
      {
        id: 'camellya-havoc-eclipse',
        label: 'Havoc Eclipse Hypercarry',
        archetype: 'Basic Attack Hypercarry',
        weaponName: 'Red Spring',
        altWeaponNames: ['Emerald of Genesis', 'Lumingloss', 'Somnoire Anchor'],
        sonataSetName: 'Havoc Eclipse',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Nightmare: Crownless',
        mainStats: {
          cost4: 'Crit. Rate / Crit. DMG',
          cost3: 'Havoc DMG% + ATK%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. Rate', 'Crit. DMG', 'Basic Attack DMG', 'ATK%', 'Energy Regen'],
        targetStats: {
          atk: '2,200+',
          critRate: '70–80%',
          critDmg: '260%+',
          energyRegen: '115–125%',
        },
        notes: 'With Red Spring and Sanhua buffs, 1x Havoc DMG% + 1x ATK% 3-cost performs virtually identically to double Havoc DMG%.',
      },
    ],
    rotations: [
      {
        id: 'camellya-sanhua-shorekeeper',
        title: 'Sanhua Hypercarry Funnel',
        teamMembers: ['Camellya', 'Sanhua', 'Shorekeeper'],
        cycleDurationSeconds: 23,
        summary: 'Ultra-fast Sanhua Concerto funnels directly into Camellya Budding Mode.',
        steps: [
          { resonatorName: 'Shorekeeper', action: 'Liberation', label: 'Basic Combo + Skill + Echo + Liberation', concertoDelta: 100 },
          { resonatorName: 'Sanhua', action: 'Intro', label: 'Intro -> Liberation -> Skill -> Forte Detonate', concertoDelta: 80 },
          { resonatorName: 'Sanhua', action: 'Echo', label: 'Heron Echo -> Outro', concertoDelta: 20, timingNote: '+38% Basic DMG' },
          { resonatorName: 'Camellya', action: 'Intro', label: 'Intro -> Skill (Blossom) -> Spin to 100 Concerto', concertoDelta: 65 },
          { resonatorName: 'Camellya', action: 'Forte', label: 'Ephemeral -> Budding Mode Spin + Liberation', concertoDelta: 35, timingNote: 'Full Sweet Dream buff' },
        ],
      },
    ],
  },
  {
    slug: 'carlotta',
    resonatorName: 'Carlotta',
    role: 'Glacio Main DPS (Resonance Skill Sniper)',
    summary:
      'Carlotta builds Moldable Crystals to unleash Fatal Finale and a four-shot Resonance Liberation execution sequence treated as Resonance Skill DMG.',
    skillPriority: ['Resonance Liberation', 'Forte Circuit', 'Resonance Skill', 'Basic Attack', 'Intro Skill'],
    strengths: [
      'Extremely safe mid-range execution with built-in freeze/immobilize on Resonance Skill.',
      'Nearly all burst damage counts as Resonance Skill DMG, scaling massively with Zhezhi.',
    ],
    tips: [
      'Always fire Fatal Finale Heavy Attack once Substance hits 100 before casting Resonance Liberation for the +80% Liberation multiplier boost.',
      'Cancel the second part of Resonance Skill (Chromatic Splendor) mid-air into Heavy Attack or Echo.',
    ],
    builds: [
      {
        id: 'carlotta-frosty-resolve',
        label: 'Frosty Resolve Skill Carry',
        archetype: 'Skill Burst Carry',
        weaponName: 'The Last Dance',
        altWeaponNames: ['Static Mist', 'Undying Flame'],
        sonataSetName: 'Frosty Resolve',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Sentry Construct',
        mainStats: {
          cost4: 'Crit. Rate / Crit. DMG',
          cost3: 'Glacio DMG% + Glacio DMG%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. Rate', 'Crit. DMG', 'Resonance Skill DMG', 'ATK%', 'Energy Regen'],
        targetStats: {
          atk: '2,150+',
          critRate: '70–75%',
          critDmg: '270%+',
          energyRegen: '120–130%',
        },
        notes: 'Use Crit. Rate 4-cost if running The Last Dance (Crit. DMG weapon) to keep Crit. Rate near 75% before Shorekeeper buffs.',
      },
    ],
    rotations: [
      {
        id: 'carlotta-zhezhi-shorekeeper',
        title: 'Zhezhi Skill Amp Rotation',
        teamMembers: ['Carlotta', 'Zhezhi', 'Shorekeeper'],
        cycleDurationSeconds: 24,
        summary: 'Zhezhi Outro boosts both Glacio DMG and Resonance Skill DMG right before Carlotta Fatal Finale + Liberation.',
        steps: [
          { resonatorName: 'Shorekeeper', action: 'Liberation', label: 'Skill + Combo + Fallacy Echo + Liberation', concertoDelta: 100 },
          { resonatorName: 'Zhezhi', action: 'Intro', label: 'Intro -> Liberation -> 3x Heavy/Skill -> Heron', concertoDelta: 100, timingNote: '+20% Glacio / +25% Skill' },
          { resonatorName: 'Carlotta', action: 'Intro', label: 'Intro -> Skill x2 -> Plunge', concertoDelta: 40 },
          { resonatorName: 'Carlotta', action: 'Forte', label: 'Fatal Finale (100 Substance)', concertoDelta: 25 },
          { resonatorName: 'Carlotta', action: 'Liberation', label: '4x Death Knell + Era of New Wave', concertoDelta: 35, timingNote: 'Sentry Echo after' },
        ],
      },
    ],
  },
  {
    slug: 'phoebe',
    resonatorName: 'Phoebe',
    role: 'Spectro Main DPS / Spectro Frazzle Enabler',
    summary:
      'Phoebe switches between Absolution (main Heavy Attack DPS) and Confession (Spectro Frazzle applier/buffer for Zani).',
    skillPriority: ['Forte Circuit', 'Resonance Liberation', 'Basic Attack', 'Resonance Skill', 'Intro Skill'],
    strengths: [
      'Dual stance flexibility: hypercarry DPS in Absolution or premier Frazzle support in Confession.',
      'Consistent Crit. Rate boost (+20%) from Eternal Radiance Sonata.',
    ],
    tips: [
      'Ensure targets have Spectro Frazzle applied (via Spectro Rover or Phoebe Confession) before entering Absolution Starflash loops.',
      'Dash-cancel inside Ring of Mirrors to reposition without losing Basic 3 -> Heavy Starflash flow.',
    ],
    builds: [
      {
        id: 'phoebe-eternal-radiance',
        label: 'Eternal Radiance Absolution DPS',
        archetype: 'Heavy Attack Hypercarry',
        weaponName: 'Luminous Hymn',
        altWeaponNames: ['Stringmaster', 'Cosmic Ripples', 'Ocean\'s Gift'],
        sonataSetName: 'Eternal Radiance',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Nightmare: Mourning Aix',
        mainStats: {
          cost4: 'Crit. DMG / Crit. Rate',
          cost3: 'Spectro DMG% + Spectro DMG%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. DMG', 'Crit. Rate', 'Heavy Attack DMG', 'ATK%', 'Energy Regen'],
        targetStats: {
          atk: '2,100+',
          critRate: '60–70% (before +20% set)',
          critDmg: '270%+',
          energyRegen: '120%',
        },
        notes: 'Eternal Radiance grants +20% Crit. Rate, so favor a Crit. DMG 4-cost when using Luminous Hymn or Stringmaster.',
      },
    ],
    rotations: [
      {
        id: 'phoebe-spectro-rover',
        title: 'Spectro Frazzle Absolution Loop',
        teamMembers: ['Phoebe', 'Rover: Spectro', 'Verina'],
        cycleDurationSeconds: 24,
        summary: 'Spectro Rover applies Frazzle + Spectro RES shred, setting up Phoebe Absolution Starflash bursts.',
        steps: [
          { resonatorName: 'Verina', action: 'Liberation', label: 'Skill + Liberation + Bell Echo', concertoDelta: 100 },
          { resonatorName: 'Rover: Spectro', action: 'Intro', label: 'Intro -> Skill -> Liberation (Frazzle)', concertoDelta: 100 },
          { resonatorName: 'Phoebe', action: 'Intro', label: 'Intro -> Hold Attack (Absolution)', concertoDelta: 30 },
          { resonatorName: 'Phoebe', action: 'Forte', label: 'Skill -> 2x (B3 + Starflash) -> Liberation', concertoDelta: 70, timingNote: 'Cast Aix Echo pre-burst' },
        ],
      },
    ],
  },
  {
    slug: 'jiyan',
    resonatorName: 'Jiyan',
    role: 'Aero Main DPS (Heavy Attack Vortex)',
    summary:
      'Jiyan channels Qingloong Mode after Resonance Liberation to cleave grouped enemies with continuous Lance of Qingloong Heavy Attacks.',
    skillPriority: ['Resonance Liberation', 'Forte Circuit', 'Resonance Skill', 'Intro Skill', 'Basic Attack'],
    strengths: [
      'Built-in AoE pull and stagger resistance during Qingloong Mode.',
      'All Qingloong hits scale as Heavy Attack DMG, pairing naturally with Mortefi.',
    ],
    tips: [
      'Dash-cancel at the end of every Qingloong Heavy Attack string to squeeze extra dragons into Mortefi Outro.',
      'Build ~130% Energy Regen so Jiyan can cast Liberation cleanly every 22s cycle.',
    ],
    builds: [
      {
        id: 'jiyan-sierra-gale',
        label: 'Sierra Gale Qingloong Carry',
        archetype: 'Heavy Attack Hypercarry',
        weaponName: 'Verdant Summit',
        altWeaponNames: ['Lustrous Razor', 'Autumntrace', 'Helios Cleaver'],
        sonataSetName: 'Sierra Gale',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Nightmare: Feilian Beringal',
        mainStats: {
          cost4: 'Crit. Rate / Crit. DMG',
          cost3: 'Aero DMG% + Aero DMG%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. Rate', 'Crit. DMG', 'Heavy Attack DMG', 'Energy Regen', 'ATK%'],
        targetStats: {
          atk: '2,150+',
          critRate: '70–75%',
          critDmg: '255%+',
          energyRegen: '125–135%',
        },
        notes: 'Nightmare: Feilian Beringal gives passive Aero & Heavy Attack DMG without needing an on-field transformation animation.',
      },
    ],
    rotations: [
      {
        id: 'jiyan-mortefi-shorekeeper',
        title: 'Mortefi Heavy Amp Cycle',
        teamMembers: ['Jiyan', 'Mortefi', 'Verina'],
        cycleDurationSeconds: 22,
        summary: 'Verina + Mortefi stack Moonlit and +38% Heavy Attack Outro for uninterrupted Qingloong spins.',
        steps: [
          { resonatorName: 'Verina', action: 'Liberation', label: 'Skill + Aerial B3 + Liberation + Echo', concertoDelta: 100 },
          { resonatorName: 'Mortefi', action: 'Intro', label: 'Intro -> Skill -> Forte -> Liberation -> Heron', concertoDelta: 100, timingNote: '+38% Heavy Outro' },
          { resonatorName: 'Jiyan', action: 'Intro', label: 'Intro -> Skill -> Echo', concertoDelta: 30 },
          { resonatorName: 'Jiyan', action: 'Liberation', label: 'Qingloong Mode (Hold Basic + Dash Cancel)', concertoDelta: 70 },
        ],
      },
    ],
  },
  {
    slug: 'xiangli-yao',
    resonatorName: 'Xiangli Yao',
    role: 'Electro Main DPS (Liberation Hypercarry)',
    summary:
      'Xiangli Yao enters Intuition via Resonance Liberation, weaving three enhanced Law of Reigns Forte slashes inside slow-motion cubes.',
    skillPriority: ['Resonance Liberation', 'Forte Circuit', 'Resonance Skill', 'Basic Attack', 'Intro Skill'],
    strengths: [
      'Brief time-slow on enhanced Skill/Forte makes dodging forgiving and boosts effective uptime.',
      'Strong quick-swap compatibility with Changli or Yinlin.',
    ],
    tips: [
      'During Intuition, use Basic 1-2-3 -> Enhanced Skill -> Law of Reigns (5 cubes) three times cleanly.',
      'Cast Tempest Mephis or Nightmare: Tempest Mephis right before Liberation.',
    ],
    builds: [
      {
        id: 'xiangli-yao-void-thunder',
        label: 'Void Thunder Liberation Carry',
        archetype: 'Liberation Hypercarry',
        weaponName: "Verity's Handle",
        altWeaponNames: ['Abyss Surges', 'Stonard', 'Hollow Mirage'],
        sonataSetName: 'Void Thunder',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Nightmare: Tempest Mephis',
        mainStats: {
          cost4: 'Crit. Rate / Crit. DMG',
          cost3: 'Electro DMG% + Electro DMG%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. Rate', 'Crit. DMG', 'Resonance Liberation DMG', 'ATK%', 'Energy Regen'],
        targetStats: {
          atk: '2,150+',
          critRate: '70–78%',
          critDmg: '255%+',
          energyRegen: '120–125%',
        },
        notes: 'Lingering Tunes is also viable (~2% behind Void Thunder) if you already have strong substats.',
      },
    ],
    rotations: [
      {
        id: 'xiangli-yinlin-shorekeeper',
        title: 'Yinlin Electro Amp Cycle',
        teamMembers: ['Xiangli Yao', 'Yinlin', 'Shorekeeper'],
        cycleDurationSeconds: 24,
        summary: 'Yinlin Outro amplifies Electro and Liberation DMG for all three Law of Reigns bursts.',
        steps: [
          { resonatorName: 'Shorekeeper', action: 'Liberation', label: 'Skill + Basic + Echo + Liberation', concertoDelta: 100 },
          { resonatorName: 'Yinlin', action: 'Intro', label: 'Intro -> Skill x2 -> Liberation -> Forte -> Heron', concertoDelta: 100 },
          { resonatorName: 'Xiangli Yao', action: 'Intro', label: 'Intro -> Skill -> Liberation (Intuition)', concertoDelta: 45 },
          { resonatorName: 'Xiangli Yao', action: 'Forte', label: '3x Law of Reigns + Skill Combo', concertoDelta: 55 },
        ],
      },
    ],
  },
  {
    slug: 'yinlin',
    resonatorName: 'Yinlin',
    role: 'Electro Sub-DPS / Coordinated Attacker',
    summary:
      'Yinlin marks enemies with Punishment Mark through Chameleon Cipher, triggering off-field Electro Coordinated Attacks and a +20% Electro / +25% Liberation Outro.',
    skillPriority: ['Forte Circuit', 'Resonance Skill', 'Resonance Liberation', 'Basic Attack', 'Intro Skill'],
    strengths: [
      'Excellent AoE wave clear and off-field Coordinated Attack coverage.',
      'Tailor-made Outro buffer for Xiangli Yao and Calcharo.',
    ],
    tips: [
      'Always swap-cancel Yinlin’s Chameleon Cipher Heavy Attack and Resonance Liberation animations.',
      'Ensure Sinner’s Mark is converted into Punishment Mark before swapping out so off-field ticks activate.',
    ],
    builds: [
      {
        id: 'yinlin-empyrean-subdps',
        label: 'Empyrean Coordinated Sub-DPS',
        archetype: 'Coordinated Sub-DPS',
        weaponName: 'Stringmaster',
        altWeaponNames: ['Cosmic Ripples', 'Augment', 'Variation'],
        sonataSetName: 'Empyrean Anthem',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Hecate',
        mainStats: {
          cost4: 'Crit. Rate / Crit. DMG',
          cost3: 'Electro DMG% + Electro DMG%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. Rate', 'Crit. DMG', 'ATK%', 'Resonance Skill DMG', 'Energy Regen'],
        targetStats: {
          atk: '2,000+',
          critRate: '70–75%',
          critDmg: '245%+',
          energyRegen: '125%',
        },
        notes: 'Moonlit Clouds (with Impermanence Heron) is a great low-investment alternative when prioritizing hypercarry ATK.',
      },
    ],
    rotations: [
      {
        id: 'yinlin-standard-subdps',
        title: 'Quick-Cipher Concerto Setup',
        teamMembers: ['Xiangli Yao', 'Yinlin', 'Verina'],
        cycleDurationSeconds: 22,
        summary: 'Fast Judgment Strike + Liberation fills Concerto and applies Punishment Mark across waves.',
        steps: [
          { resonatorName: 'Yinlin', action: 'Skill', label: 'Skill (Magnetic Roar) -> B2/B3 -> Skill 2', concertoDelta: 45 },
          { resonatorName: 'Yinlin', action: 'Liberation', label: 'Liberation -> Heavy (Chameleon Cipher)', concertoDelta: 40, timingNote: 'Applies Punishment Mark' },
          { resonatorName: 'Yinlin', action: 'Echo', label: 'Heron / Hecate Echo -> Outro', concertoDelta: 15 },
        ],
      },
    ],
  },
];

import type { CuratedGuide } from '../../types/guide.ts';

export const SUPPORT_AND_FLEX_GUIDES: CuratedGuide[] = [
  {
    slug: 'shorekeeper',
    resonatorName: 'Shorekeeper',
    role: 'Spectro Universal Support (Crit Buffer & Healer)',
    summary:
      'Shorekeeper deploys Stellarealm zones that evolve on teammate Intro Skills, granting team-wide Crit. Rate, Crit. DMG, healing, and +15% DMG Amplify.',
    skillPriority: ['Resonance Liberation', 'Forte Circuit', 'Resonance Skill', 'Intro Skill', 'Basic Attack'],
    strengths: [
      'Up to +12.5% Crit. Rate and +25% Crit. DMG team buff at 250% Energy Regen.',
      'Discernment Intro deals guaranteed Crit DMG while healing and continuing the rotation.',
    ],
    tips: [
      'Stack Energy Regen toward 230–250% (Fallacy of No Return + Inherent Skill give +20% in combat, so 230% sheet ER hits the 250% cap).',
      'Trigger two teammate Intro Skills inside Stellarealm to upgrade it to Supernal before returning to Shorekeeper for Discernment.',
    ],
    builds: [
      {
        id: 'shorekeeper-rejuvenating-er',
        label: '250% ER Stellarealm Support',
        archetype: 'Team Buffer / Healer',
        weaponName: 'Stellar Symphony',
        altWeaponNames: ['Variation', 'Call of the Abyss', 'Rectifier of Voyager'],
        sonataSetName: 'Rejuvenating Glow',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Fallacy of No Return',
        mainStats: {
          cost4: 'Crit. DMG / HP%',
          cost3: 'Energy Regen% + Energy Regen%',
          cost1: 'HP% + HP%',
        },
        substatPriority: ['Energy Regen', 'HP%', 'Crit. DMG', 'Flat HP', 'Resonance Liberation DMG'],
        targetStats: {
          atk: '1,300+',
          critRate: 'N/A (Discernment auto-crits)',
          critDmg: '210%+',
          energyRegen: '230% out-of-combat (250% in combat)',
        },
        notes: 'Variation at high refinement rivals Stellar Symphony for Concerto speed.',
      },
    ],
    rotations: [
      {
        id: 'shorekeeper-opener',
        title: 'Stellarealm Opener & Discernment Loop',
        teamMembers: ['Main DPS', 'Sub-DPS', 'Shorekeeper'],
        cycleDurationSeconds: 25,
        summary: 'Fastest Concerto build using Basic 1-4 -> Heavy Illation -> Skill -> Fallacy -> Liberation.',
        steps: [
          { resonatorName: 'Shorekeeper', action: 'Basic', label: 'B1-B4 -> Heavy (Illation)', concertoDelta: 32 },
          { resonatorName: 'Shorekeeper', action: 'Skill', label: 'Chaos Theory + Fallacy Echo', concertoDelta: 45 },
          { resonatorName: 'Shorekeeper', action: 'Liberation', label: 'End Loop (Stellarealm)', concertoDelta: 23, timingNote: 'Outro to Sub-DPS' },
          { resonatorName: 'Shorekeeper', action: 'Intro', label: 'Discernment (3rd cycle return)', concertoDelta: 20, timingNote: 'Supernal tier reached' },
        ],
      },
    ],
  },
  {
    slug: 'verina',
    resonatorName: 'Verina',
    role: 'Spectro Fast-Concerto Healer & Buffer',
    summary:
      'Verina remains the fastest-field-time healer in Wuthering Waves, delivering +15% All-Type DMG Amplify, +20% ATK, and Coordinated Attacks in under 4 seconds.',
    skillPriority: ['Forte Circuit', 'Resonance Liberation', 'Resonance Skill', 'Intro Skill', 'Basic Attack'],
    strengths: [
      'Ultra-short 3–4s field time when using Variation + jump-cancel aerial attacks.',
      'Applies Coordinated Attacks for Jinhsi Incandescence stacking.',
    ],
    tips: [
      'After Skill + Liberation, Jump and tap Basic Attack 2–3 times to spend Photosynthesis stacks mid-air and rapidly fill Concerto.',
      'Equip Bell-Borne Geochelone or Fallacy of No Return for extra team utility.',
    ],
    builds: [
      {
        id: 'verina-rejuvenating-fast',
        label: 'Rejuvenating Glow Fast-Swap',
        archetype: 'Healer / Amplifier',
        weaponName: 'Variation',
        altWeaponNames: ['Stellar Symphony', 'Comet Flare', 'Rectifier of Voyager'],
        sonataSetName: 'Rejuvenating Glow',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Fallacy of No Return',
        mainStats: {
          cost4: 'Healing Bonus / ATK%',
          cost3: 'Energy Regen% + Energy Regen%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Energy Regen', 'ATK%', 'Flat ATK', 'HP%', 'DEF%'],
        targetStats: {
          atk: '1,800+',
          critRate: 'Any',
          critDmg: 'Any',
          energyRegen: '200–230%',
        },
        notes: 'Verina’s healing scales with ATK%, not HP%. Prioritize ATK% 1-costs and Energy Regen 3-costs.',
      },
    ],
    rotations: [
      {
        id: 'verina-3sec-concerto',
        title: '3.5-Second Aerial Concerto',
        teamMembers: ['Main DPS', 'Sub-DPS', 'Verina'],
        cycleDurationSeconds: 22,
        summary: 'Skill -> Liberation -> Jump + Mid-Air Basic 3 -> Echo -> Outro.',
        steps: [
          { resonatorName: 'Verina', action: 'Intro', label: 'Intro -> Skill (Botany Experiment)', concertoDelta: 35 },
          { resonatorName: 'Verina', action: 'Liberation', label: 'Arboreal Flourish + Jump -> Mid-Air B1-B3', concertoDelta: 55 },
          { resonatorName: 'Verina', action: 'Echo', label: 'Bell-Borne / Fallacy Echo -> Outro', concertoDelta: 10, timingNote: '+15% DMG Amplify' },
        ],
      },
    ],
  },
  {
    slug: 'sanhua',
    resonatorName: 'Sanhua',
    role: 'Glacio Hybrid Sub-DPS (Basic Attack Buffer)',
    summary:
      'Sanhua boasts one of the fastest Concerto rotations in the game (~2.5s), detonating Ice Prisms to feed +38% Basic Attack DMG Outro into Camellya or Encore.',
    skillPriority: ['Forte Circuit', 'Resonance Liberation', 'Resonance Skill', 'Intro Skill', 'Basic Attack'],
    strengths: [
      'Sub-3-second Concerto generation with zero downtime.',
      '+38% Basic Attack DMG Outro + 20% ATK (S6) makes her the premier Basic Attack support.',
    ],
    tips: [
      'Hold Basic Attack during Liberation/Skill animation so your Detonate window triggers the instant the cursor enters the blue Forte zone.',
      'Cancel Detonate recovery directly into Impermanence Heron Echo -> Outro.',
    ],
    builds: [
      {
        id: 'sanhua-moonlit-burst',
        label: 'Moonlit Clouds Concerto Sub-DPS',
        archetype: 'Fast Sub-DPS',
        weaponName: 'Emerald of Genesis',
        altWeaponNames: ['Overture', 'Commando of Conviction', 'Lumingloss'],
        sonataSetName: 'Moonlit Clouds',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Impermanence Heron',
        mainStats: {
          cost4: 'Crit. Rate / Crit. DMG',
          cost3: 'Glacio DMG% + Glacio DMG%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. Rate', 'Crit. DMG', 'ATK%', 'Energy Regen', 'Resonance Liberation DMG'],
        targetStats: {
          atk: '1,950+',
          critRate: '65–75%',
          critDmg: '240%+',
          energyRegen: '120–130%',
        },
        notes: 'Use Overture if you need extra Energy Regen and faster Concerto at low investment.',
      },
    ],
    rotations: [
      {
        id: 'sanhua-instant-detonate',
        title: 'Instant Prism Detonate',
        teamMembers: ['Camellya', 'Sanhua', 'Shorekeeper'],
        cycleDurationSeconds: 22,
        summary: 'Intro -> Liberation -> Skill -> Hold Detonate -> Heron -> Outro.',
        steps: [
          { resonatorName: 'Sanhua', action: 'Intro', label: 'Intro (Ice Prism)', concertoDelta: 20 },
          { resonatorName: 'Sanhua', action: 'Liberation', label: 'Glacial Gaze + Eternal Frost Skill', concertoDelta: 45 },
          { resonatorName: 'Sanhua', action: 'Forte', label: 'Heavy Detonate (All Prisms)', concertoDelta: 25 },
          { resonatorName: 'Sanhua', action: 'Echo', label: 'Impermanence Heron -> Outro', concertoDelta: 10, timingNote: '+38% Basic DMG +22.5% ATK' },
        ],
      },
    ],
  },
  {
    slug: 'rover-havoc',
    resonatorName: 'Rover: Havoc',
    role: 'Havoc Main / Quick-Swap DPS',
    summary:
      'Havoc Rover builds Umbra to enter Dark Surge state, converting attacks into swift Havoc slashes with high Resonance Liberation burst multipliers.',
    skillPriority: ['Resonance Liberation', 'Forte Circuit', 'Resonance Skill', 'Basic Attack', 'Intro Skill'],
    strengths: [
      'Free S6 access with strong single-target Liberation nuke.',
      'Flexible as either main carry (with Danjin/Sanhua) or quick-swap burst partner.',
    ],
    tips: [
      'Enter Dark Surge via Heavy Attack Devastation once Umbra reaches 100 before casting Deadening Abyss (Liberation).',
      'Dreamless Echo deals +50% DMG when cast within 5 seconds after Havoc Rover’s Resonance Liberation.',
    ],
    builds: [
      {
        id: 'rover-havoc-eclipse',
        label: 'Havoc Eclipse Dark Surge DPS',
        archetype: 'Burst / Quick-Swap DPS',
        weaponName: 'Emerald of Genesis',
        altWeaponNames: ['Red Spring', 'Commando of Conviction', 'Lumingloss'],
        sonataSetName: 'Havoc Eclipse',
        echoPattern: '4-3-3-1-1',
        recommendedMainEcho: 'Dreamless',
        mainStats: {
          cost4: 'Crit. Rate / Crit. DMG',
          cost3: 'Havoc DMG% + Havoc DMG%',
          cost1: 'ATK% + ATK%',
        },
        substatPriority: ['Crit. Rate', 'Crit. DMG', 'Resonance Liberation DMG', 'ATK%', 'Basic Attack DMG'],
        targetStats: {
          atk: '2,050+',
          critRate: '70–75%',
          critDmg: '250%+',
          energyRegen: '120%',
        },
        notes: 'Dreamless Echo pairs uniquely with Havoc Rover because Liberation boosts Dreamless damage by 50%.',
      },
    ],
    rotations: [
      {
        id: 'rover-havoc-danjin',
        title: 'Dark Surge -> Liberation -> Dreamless',
        teamMembers: ['Rover: Havoc', 'Danjin', 'Verina'],
        cycleDurationSeconds: 22,
        summary: 'Danjin Outro (+23% Havoc DMG) feeds directly into Dark Surge -> Liberation -> Dreamless.',
        steps: [
          { resonatorName: 'Verina', action: 'Liberation', label: 'Skill + Liberation + Echo', concertoDelta: 100 },
          { resonatorName: 'Danjin', action: 'Intro', label: 'Intro -> Skill Combos -> Chaoscleave -> Heron', concertoDelta: 100, timingNote: '+23% Havoc Outro' },
          { resonatorName: 'Rover: Havoc', action: 'Intro', label: 'Intro -> Skill -> Heavy (Dark Surge)', concertoDelta: 55 },
          { resonatorName: 'Rover: Havoc', action: 'Liberation', label: 'Deadening Abyss -> Dreamless Echo', concertoDelta: 45, timingNote: '+50% Dreamless bonus' },
        ],
      },
    ],
  },
];

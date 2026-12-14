import type { EchoSetupPattern, RotationStep } from './user.ts';

export interface CuratedBuildPreset {
  id: string;
  label: string;
  archetype: string;
  weaponName: string;
  altWeaponNames: string[];
  sonataSetName: string;
  echoPattern: EchoSetupPattern;
  recommendedMainEcho: string;
  mainStats: {
    cost4: string;
    cost3: string;
    cost1: string;
  };
  substatPriority: string[];
  targetStats: {
    atk: string;
    critRate: string;
    critDmg: string;
    energyRegen: string;
  };
  notes: string;
}

export interface CuratedRotationPreset {
  id: string;
  title: string;
  teamMembers: string[];
  cycleDurationSeconds: number;
  summary: string;
  steps: Omit<RotationStep, 'id' | 'resonatorId'>[];
}

export interface CuratedGuide {
  /** Normalized slug or lowercased Resonator name for resilient matching */
  slug: string;
  resonatorName: string;
  role: string;
  summary: string;
  skillPriority: string[];
  strengths: string[];
  tips: string[];
  builds: CuratedBuildPreset[];
  rotations: CuratedRotationPreset[];
}

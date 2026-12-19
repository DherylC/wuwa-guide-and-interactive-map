import type { EchoSetupPattern } from './user.ts';

export interface CharacterWeaponRec {
  weaponId?: string;
  weaponName: string;
  refinement: number;
  percentage: string;
  percentageAlt?: string;
  isSignature?: boolean;
  comment: string;
}

export interface CharacterEchoSetRec {
  type: string;
  sonataSetIds: string[];
  sonataSetNames: string[];
  mainEchoId?: string;
  mainEchoName?: string;
  percentage: string;
  comment: string;
}

export interface CharacterEchoStatRec {
  pattern: EchoSetupPattern;
  cost4: string;
  cost3: string;
  cost1: string;
  substatPriority: string[];
  comment: string;
}

export interface CharacterEndgameStat {
  label: string;
  value: string;
  note?: string;
}

export interface CharacterSkillPriority {
  order: string[];
  comment: string;
}

export interface CharacterTeamSlotOption {
  resonatorId?: string;
  name: string;
}

export interface CharacterTeamRec {
  id: string;
  name: string;
  slots: Array<{ options: CharacterTeamSlotOption[] }>;
  comment: string;
}

export interface CharacterSynergyRec {
  options: CharacterTeamSlotOption[];
  comment: string;
}

export interface CharacterRotationSection {
  heading: string;
  paragraphs: string[];
}

export interface CharacterBuildGuide {
  resonatorId: string;
  slug: string;
  resonatorName: string;
  source: 'prydwen';
  updatedVersion?: string;
  updatedAt?: string;
  weapons: CharacterWeaponRec[];
  echoSets: CharacterEchoSetRec[];
  echoStats: CharacterEchoStatRec[];
  endgameStats: CharacterEndgameStat[];
  skillPriority: CharacterSkillPriority | null;
  teams: CharacterTeamRec[];
  synergies: CharacterSynergyRec[];
  rotationSections: CharacterRotationSection[];
}

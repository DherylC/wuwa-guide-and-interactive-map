import type { Echo, Resonator, SonataSet, Weapon } from '../../types/game.ts';
import { RecommendedBuildPanel } from './RecommendedBuildPanel.tsx';

interface BuildsTabProps {
  resonator: Resonator;
  weapons: Weapon[];
  sonataSets: SonataSet[];
  echoes: Echo[];
}

export function BuildsTab({
  resonator,
  weapons,
  sonataSets,
  echoes,
}: BuildsTabProps) {
  return (
    <RecommendedBuildPanel
      resonator={resonator}
      weapons={weapons}
      sonataSets={sonataSets}
      echoes={echoes}
    />
  );
}

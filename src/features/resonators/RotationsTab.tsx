import type { Resonator } from '../../types/game.ts';
import { RecommendedTeamsPanel } from './RecommendedTeamsPanel.tsx';

interface RotationsTabProps {
  resonator: Resonator;
  allResonators: Resonator[];
}

export function RotationsTab({
  resonator,
  allResonators,
}: RotationsTabProps) {
  return (
    <RecommendedTeamsPanel
      resonator={resonator}
      allResonators={allResonators}
    />
  );
}

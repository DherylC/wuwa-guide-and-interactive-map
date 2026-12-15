import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { Type } from '../../styles/Type.ts';
import { EchoesArchive } from './EchoesArchive.tsx';
import { ItemsArchive } from './ItemsArchive.tsx';
import { MonstersArchive } from './MonstersArchive.tsx';
import { SonataSetsArchive } from './SonataSetsArchive.tsx';
import { WeaponsArchive } from './WeaponsArchive.tsx';

type CompendiumTab = 'weapons' | 'echoes' | 'sonatas' | 'monsters' | 'items';

const COMPENDIUM_TAB_KEY = 'woowa:compendium-tab';

function parseCompendiumTab(raw: string | null): CompendiumTab {
  if (
    raw === 'echoes' ||
    raw === 'sonatas' ||
    raw === 'monsters' ||
    raw === 'items' ||
    raw === 'weapons'
  ) {
    return raw;
  }
  return 'weapons';
}

export function CompendiumPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const sonataParam = searchParams.get('sonata');
  const storedTab =
    typeof window !== 'undefined' ? window.sessionStorage.getItem(COMPENDIUM_TAB_KEY) : null;
  const activeTab = parseCompendiumTab(rawTab ?? storedTab);

  useDocumentMeta(
    'Compendium — Weapons, Echoes, Sonata Sets, Monsters & Items — WooWa',
    'Browse Wuthering Waves weapons, Echoes with rarity scaling, Sonata sets and their Echoes, Monsters with resistances & level stats, and all Items.'
  );

  const { showBeta } = useBetaMode();
  const weaponsRaw = useLiveQuery(() => db.weapons.toArray(), []);
  const echoesRaw = useLiveQuery(() => db.echoes.toArray(), []);
  const sonataSetsRaw = useLiveQuery(() => db.sonataSets.toArray(), []);
  const monstersRaw = useLiveQuery(() => db.monsters.toArray(), []);
  const itemsRaw = useLiveQuery(() => db.items.toArray(), []);

  // memo: expensive over full catalog
  const weapons = useMemo(
    () => (weaponsRaw ? filterBetaVisible(weaponsRaw, showBeta) : undefined),
    [weaponsRaw, showBeta]
  );
  // memo: expensive over full catalog
  const echoes = useMemo(
    () => (echoesRaw ? filterBetaVisible(echoesRaw, showBeta) : undefined),
    [echoesRaw, showBeta]
  );
  // memo: expensive over full catalog
  const sonataSets = useMemo(
    () => (sonataSetsRaw ? filterBetaVisible(sonataSetsRaw, showBeta) : undefined),
    [sonataSetsRaw, showBeta]
  );
  // memo: expensive over full catalog
  const monsters = useMemo(
    () => (monstersRaw ? filterBetaVisible(monstersRaw, showBeta) : undefined),
    [monstersRaw, showBeta]
  );
  // memo: expensive over full catalog
  const items = useMemo(
    () => (itemsRaw ? filterBetaVisible(itemsRaw, showBeta) : undefined),
    [itemsRaw, showBeta]
  );

  const handleTabChange = (next: CompendiumTab) => {
    window.sessionStorage.setItem(COMPENDIUM_TAB_KEY, next);
    setSearchParams({ tab: next }, { replace: true });
  };

  const handleInspectSonata = (sonataId: string) => {
    window.sessionStorage.setItem(COMPENDIUM_TAB_KEY, 'sonatas');
    setSearchParams({ tab: 'sonatas', sonata: sonataId }, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3 sm:gap-4 sm:pb-4">
        <h1 className={Type.pageTitle}>Compendium</h1>
        <SegmentedControl
          ariaLabel="Compendium section"
          value={activeTab}
          onChange={handleTabChange}
          options={[
            { value: 'weapons', label: 'Weapons', count: weapons?.length },
            { value: 'echoes', label: 'Echoes', count: echoes?.length },
            { value: 'sonatas', label: 'Sonata Sets', count: sonataSets?.length },
            { value: 'monsters', label: 'Monsters', count: monsters?.length },
            { value: 'items', label: 'Items', count: items?.length },
          ]}
        />
      </div>

      {activeTab === 'weapons' ? <WeaponsArchive weapons={weapons ?? []} /> : null}
      {activeTab === 'echoes' ? (
        <EchoesArchive
          echoes={echoes ?? []}
          sonataSets={sonataSets ?? []}
          onInspectSonata={handleInspectSonata}
        />
      ) : null}
      {activeTab === 'sonatas' ? (
        <SonataSetsArchive
          echoes={echoes ?? []}
          sonataSets={sonataSets ?? []}
          initialSonataId={sonataParam}
        />
      ) : null}
      {activeTab === 'monsters' ? <MonstersArchive monsters={monsters ?? []} /> : null}
      {activeTab === 'items' ? <ItemsArchive items={items ?? []} /> : null}
    </div>
  );
}

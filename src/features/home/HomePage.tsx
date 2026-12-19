import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  ArrowSquareOut,
  BookOpen,
  Compass,
  Database,
  GithubLogo,
  MapTrifold,
  ShieldCheck,
  Sparkle,
  UsersThree,
} from '@phosphor-icons/react';
import { ShaderBackdrop } from '../../components/ui/ShaderBackdrop.tsx';
import { db } from '../../db/schema.ts';
import { useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';

interface DataCredit {
  name: string;
  url: string;
  docsUrl?: string;
  docsLabel?: string;
  role: string;
  details: string;
  icon: typeof Database;
}

const CREDITS: DataCredit[] = [
  {
    name: 'Encore API (encore.moe)',
    url: 'https://encore.moe',
    docsUrl: 'https://api-v2.encore.moe/_docs/scalar',
    docsLabel: 'API Scalar Docs',
    role: 'Primary Game Database & Assets',
    details:
      'Supplies Resonator stats & Lv. 1–10 Forte multipliers, Resonance Chains, Weapons, Echoes, Sonata Sets, Monsters (Lv. 1–120 curves), Items, Tower of Adversity, Whimpering Wastes, DP Matrix, FoTG, Achievements, Story Quests, Lore, Loading Screens, and .webp iconography.',
    icon: Database,
  },
  {
    name: 'Wuthering.gg (wuthering.gg)',
    url: 'https://wuthering.gg/map',
    role: 'Interactive Map Tiles & Pin Registry',
    details:
      'Powers multi-region Solaris-3 tile pyramids (Huanglong, Black Shores, Rinascita, Lahai-Roi, Mengzhou & sub-zones), calibrated map pin coordinates, and official map marker icons.',
    icon: MapTrifold,
  },
  {
    name: 'Prydwen.gg (prydwen.gg)',
    url: 'https://www.prydwen.gg/wuthering-waves/',
    role: 'Resonator Builds, Teams & Rotations',
    details:
      'Supplies character weapon damage comparisons, Echo set pairings, main/substat priorities, endgame stat targets, team compositions, and rotation guides.',
    icon: BookOpen,
  },
  {
    name: 'Wuthering Waves Wiki (Fandom)',
    url: 'https://wutheringwaves.fandom.com/wiki/Convene',
    role: 'Convene Banner History & Artwork',
    details:
      'Supplies historical Convene banner schedules from version 1.0 onward, rate-up histories, and official Convene banner visuals.',
    icon: Sparkle,
  },
  {
    name: 'Kuro Games — Wuthering Waves',
    url: 'https://wutheringwaves.kurogames.com',
    role: 'Official Game IP & Worldbuilding',
    details:
      'All character artwork, game terminology, combat mechanics, and Solaris-3 world assets belong to Kuro Games. WooWa is a non-commercial community reference.',
    icon: ShieldCheck,
  },
];

const HERO_CATEGORIES = [
  { label: 'Resonators', to: '/resonators', key: 'rCount' },
  { label: 'Weapons', to: '/compendium?tab=weapons', key: 'wCount' },
  { label: 'Echoes', to: '/compendium?tab=echoes', key: 'eCount' },
  { label: 'Monsters', to: '/compendium?tab=monsters', key: 'mCount' },
  { label: 'Items', to: '/compendium?tab=items', key: 'iCount' },
] as const;

export function HomePage() {
  useDocumentMeta(
    'WooWa — Wuthering Waves Guide, Build Planner & Solaris-3 Map',
    'Community Wuthering Waves guide, Lv. 1-10 Forte multipliers, weapons, echoes, monsters, items, complete archive, and interactive Solaris-3 map.'
  );

  const { showBeta } = useBetaMode();

  const counts = useLiveQuery(async () => {
    const [resList, wpnList, echoList, monList, itemList] = await Promise.all([
      db.resonators.toArray(),
      db.weapons.toArray(),
      db.echoes.toArray(),
      db.monsters.toArray(),
      db.items.toArray(),
    ]);
    const countVisible = <T extends { isBeta?: boolean }>(arr: T[]) =>
      showBeta ? arr.length : arr.filter((x) => !x.isBeta).length;
    return {
      rCount: countVisible(resList),
      wCount: countVisible(wpnList),
      eCount: countVisible(echoList),
      mCount: countVisible(monList),
      iCount: countVisible(itemList),
    };
  }, [showBeta]);

  return (
    <div>
      <section className="relative flex min-h-dvh flex-col justify-center overflow-hidden border-b border-zinc-800">
        <ShaderBackdrop
          variant="hero"
          colors={['#1e1b4b', '#b45309', '#0e7490', '#09090b']}
        />

        <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl space-y-5">
            <h1 className={Type.displayHero}>
              Wuthering Waves Archive and Interactive Map
            </h1>
            <p className={Type.heroSubtitle}>
              Explore verified Encore Forte multipliers, character dossiers, build & Concerto rotation planners, weapons, Echoes, monsters, items, endgame archives, and a 16-region Solaris-3 map.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/resonators"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-amber-400 px-4 py-2.5 text-sm font-medium text-zinc-950 transition-colors hover:bg-amber-300 sm:w-auto sm:py-2"
              >
                <UsersThree size={16} weight="bold" />
                <span>Browse Resonators</span>
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/map"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-zinc-700 bg-[#111114]/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-zinc-500 hover:bg-zinc-900 sm:w-auto sm:py-2"
              >
                <Compass size={16} />
                <span>Open Map</span>
              </Link>
              <Link
                to="/archive"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-zinc-700 bg-[#111114]/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-zinc-500 hover:bg-zinc-900 sm:w-auto sm:py-2"
              >
                <span>Explore Full Archive</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 divide-x divide-y divide-zinc-800/80 rounded-lg border border-zinc-800 bg-[#111114]/90 sm:grid-cols-5 sm:divide-y-0">
            {HERO_CATEGORIES.map((category) => (
              <Link
                key={category.to}
                to={category.to}
                className={cn(
                  'group flex flex-col p-4 transition-colors hover:bg-[#18181c]',
                  category.key === 'iCount' && 'col-span-2 sm:col-span-1'
                )}
              >
                <span className={cn(Type.label, 'flex items-center justify-between gap-2')}>
                  {category.label}
                  <ArrowRight
                    size={12}
                    className="text-zinc-600 transition-colors group-hover:text-amber-300"
                  />
                </span>
                <span className={cn(Type.monoLarge, 'mt-1')}>
                  {counts?.[category.key] ?? '—'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
          <h2 className={Type.sectionHeading}>Data Sources & API Credits</h2>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200"
          >
            <span>Local sync & backup status</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CREDITS.map((credit) => {
            const Icon = credit.icon;
            return (
              <article
                key={credit.name}
                className="flex flex-col justify-between gap-4 rounded-lg border border-zinc-800 bg-[#111114] p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-zinc-100">
                      <Icon size={18} className="shrink-0 text-amber-300" />
                      <h3 className={Type.cardTitle}>{credit.name}</h3>
                    </div>
                  </div>
                  <div className="font-mono text-[11px] text-cyan-300">{credit.role}</div>
                  <p className={Type.bodyMuted}>{credit.details}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-zinc-800/80 pt-3">
                  <a
                    href={credit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#09090b] px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-amber-500/60 hover:text-amber-200"
                  >
                    <span>Visit Website</span>
                    <ArrowSquareOut size={13} />
                  </a>
                  {credit.docsUrl ? (
                    <a
                      href={credit.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200"
                    >
                      <span>{credit.docsLabel ?? 'Documentation'}</span>
                      <ArrowSquareOut size={12} />
                    </a>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-[#111114] px-5 py-3.5 text-xs">
          <span className="font-medium text-zinc-200">Frontend by Dheryl</span>
          <a
            href="https://github.com/DherylC"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#09090b] px-3 py-1.5 font-mono text-xs text-zinc-200 transition-colors hover:border-amber-500/60 hover:text-amber-200"
          >
            <GithubLogo size={14} weight="bold" />
            <span>github.com/DherylC</span>
            <ArrowSquareOut size={12} />
          </a>
        </div>
      </section>
    </div>
  );
}

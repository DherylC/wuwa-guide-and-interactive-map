import { Link, useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  BookOpenText,
  ChatDots,
  Compass,
  Image as ImageIcon,
  Medal,
  Sparkle,
  Trophy,
} from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { Type } from '../../styles/Type.ts';

type ArchiveTab = 'endgame' | 'areas' | 'achievements' | 'stories' | 'records';

const ARCHIVE_TAB_KEY = 'woowa:archive-tab';

function parseArchiveTab(raw: string | null): ArchiveTab {
  if (
    raw === 'areas' ||
    raw === 'achievements' ||
    raw === 'stories' ||
    raw === 'records' ||
    raw === 'endgame'
  ) {
    return raw;
  }
  return 'endgame';
}

export function ArchivePage() {
  useDocumentMeta(
    'World & Endgame Archive — WooWa',
    'Complete Solaris-3 Archive: Tower of Adversity seasons, Whimpering Wastes, DP Matrix, FoTG, Exploration Areas, Achievements, Story Quest transcripts, Information, Loading Screens, Terms, Namecards & Titles.'
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const storedTab =
    typeof window !== 'undefined' ? window.sessionStorage.getItem(ARCHIVE_TAB_KEY) : null;
  const tab = parseArchiveTab(searchParams.get('tab') ?? storedTab);

  const setTab = (next: ArchiveTab) => {
    window.sessionStorage.setItem(ARCHIVE_TAB_KEY, next);
    setSearchParams({ tab: next }, { replace: true });
  };

  const archive = useLiveQuery(() => db.archive.get('current'), []);
  const { showBeta } = useBetaMode();

  const visibleToaSeasons = filterBetaVisible(archive?.endgame.toaSeasons ?? [], showBeta);
  const visibleWhiwaSeasons = filterBetaVisible(archive?.endgame.whiwaSeasons ?? [], showBeta);
  const visibleDpMatrixCycles = filterBetaVisible(archive?.endgame.dpMatrixCycles ?? [], showBeta);
  const visibleFotgCycles = filterBetaVisible(archive?.endgame.fotgCycles ?? [], showBeta);
  const visibleInfoEntries = filterBetaVisible(archive?.infoEntries ?? [], showBeta);
  const visibleTerms = filterBetaVisible(archive?.terms ?? [], showBeta);
  const visibleNamecards = filterBetaVisible(archive?.namecards ?? [], showBeta);
  const visibleTitles = filterBetaVisible(archive?.titles ?? [], showBeta);
  const visiblePhoneChats = filterBetaVisible(archive?.phoneChats ?? [], showBeta);
  const visibleLoadingScreens = showBeta
    ? archive?.loadingScreenCount ?? 0
    : archive?.releaseLoadingScreenCount ?? archive?.loadingScreenCount ?? 0;

  const totalStories = (archive?.stories ?? []).reduce((acc, s) => acc + s.count, 0);
  const totalAchievements = (archive?.achievements ?? []).reduce(
    (acc, a) => acc + (a.achievementCount ?? a.groups.length),
    0
  );
  const totalAreas = (archive?.explorationCountries ?? []).reduce(
    (acc, c) => acc + c.areas.length,
    0
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <h1 className={Type.pageTitle}>World & Endgame Archive</h1>
        <SegmentedControl
          ariaLabel="Archive section"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'endgame', label: 'Endgame' },
            { value: 'areas', label: 'Exploration Areas', count: totalAreas },
            { value: 'achievements', label: 'Achievements', count: totalAchievements || archive?.achievements.length },
            { value: 'stories', label: 'Quests & Stories', count: totalStories },
            { value: 'records', label: 'Lore, Terms & Profile' },
          ]}
        />
      </div>

      {!archive ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6">
          <p className={Type.bodyMuted}>Loading archive index…</p>
        </div>
      ) : null}

      {archive && tab === 'endgame' ? (
        <div className="space-y-8">
          <section className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <h2 className={Type.sectionHeading}>Tower of Adversity</h2>
              <span className={Type.monoSmall}>{visibleToaSeasons.length} Cycles</span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
              {visibleToaSeasons.slice().reverse().map((s) => (
                <Link
                  key={s.id}
                  to={`/archive/toa/${s.id}`}
                  className="group flex items-center justify-between gap-1.5 rounded border border-zinc-800 bg-[#09090b] px-2 py-1.5 text-xs transition-colors hover:border-amber-500/50 sm:px-3 sm:py-2"
                >
                  <span className="flex min-w-0 items-center gap-1.5 font-medium text-zinc-100 group-hover:text-amber-200">
                    <span className="truncate">{s.name}</span>
                    {s.isBeta ? (
                      <span className="shrink-0 rounded border border-cyan-500/40 bg-cyan-500/10 px-1 font-mono text-[9px] text-cyan-300">
                        BETA
                      </span>
                    ) : null}
                  </span>
                  <ArrowRight size={12} className="shrink-0 text-zinc-500 group-hover:text-amber-300" />
                </Link>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                <h2 className={Type.sectionHeading}>Whimpering Wastes</h2>
                <span className={Type.monoSmall}>{visibleWhiwaSeasons.length} Seasons</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {visibleWhiwaSeasons.slice().reverse().map((w) => (
                  <Link
                    key={w.season}
                    to={`/archive/whiwa/${w.season}`}
                    className="group flex items-center justify-between gap-1.5 rounded border border-zinc-800 bg-[#09090b] px-2 py-1.5 text-xs transition-colors hover:border-amber-500/50 sm:px-3 sm:py-2"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 font-medium text-zinc-100 group-hover:text-amber-200">
                      <span className="truncate">{w.name}</span>
                      {w.isBeta ? (
                        <span className="shrink-0 rounded border border-cyan-500/40 bg-cyan-500/10 px-1 font-mono text-[9px] text-cyan-300">
                          BETA
                        </span>
                      ) : null}
                    </span>
                    <ArrowRight size={12} className="shrink-0 text-zinc-500 group-hover:text-amber-300" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                <h2 className={Type.sectionHeading}>DP Matrix Cycles</h2>
                <span className={Type.monoSmall}>{visibleDpMatrixCycles.length} Cycles</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {visibleDpMatrixCycles.slice().reverse().map((d) => (
                  <Link
                    key={d.season}
                    to={`/archive/dpmatrix/${d.season}`}
                    className="group flex items-center justify-between gap-1.5 rounded border border-zinc-800 bg-[#09090b] px-2 py-1.5 text-xs transition-colors hover:border-cyan-500/50 sm:px-3 sm:py-2"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 font-medium text-cyan-200 group-hover:text-cyan-100">
                      <span className="truncate">{d.name}</span>
                      {d.isBeta ? (
                        <span className="shrink-0 rounded border border-cyan-500/40 bg-cyan-500/10 px-1 font-mono text-[9px] text-cyan-300">
                          BETA
                        </span>
                      ) : null}
                    </span>
                    <ArrowRight size={12} className="shrink-0 text-zinc-500 group-hover:text-cyan-300" />
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {visibleFotgCycles.length > 0 ? (
            <section className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-2.5">
                <h2 className={Type.sectionHeading}>Fantasies of the Thousand Gateways</h2>
                <div className="flex items-center gap-3">
                  <Link
                    to="/archive/fotg/buffpool"
                    className="inline-flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
                  >
                    <Sparkle size={13} />
                    <span>Buff Pool ({archive.fotgBuffCount ?? 659})</span>
                  </Link>
                  <span className={Type.monoSmall}>{visibleFotgCycles.length} Weeks</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {visibleFotgCycles.slice().reverse().map((f) => (
                  <Link
                    key={f.id}
                    to={`/archive/fotg/${f.id}`}
                    className="rounded border border-zinc-800 bg-[#09090b] px-2 py-1.5 text-xs transition-colors hover:border-amber-500/50 sm:px-2.5 sm:py-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-amber-300">#{f.id}</span>
                      {f.isBeta ? (
                        <span className="rounded border border-cyan-500/40 bg-cyan-500/10 px-1 font-mono text-[9px] text-cyan-300">
                          BETA
                        </span>
                      ) : f.current ? (
                        <span className="rounded bg-emerald-500/20 px-1 text-[10px] text-emerald-300">
                          Active
                        </span>
                      ) : null}
                    </div>
                    <div className={Type.monoSmall}>
                      {f.start} → {f.finish}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {archive && tab === 'areas' ? (
        <div className="space-y-6">
          {(archive.explorationCountries ?? []).map((country) => (
            <section
              key={country.id}
              className="space-y-4 rounded-lg border border-zinc-800 bg-[#111114] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-3">
                  {country.iconUrl ? (
                    <AssetImage
                      src={country.iconUrl}
                      alt={country.title}
                      fallbackText={country.title}
                      width={28}
                      height={28}
                      className="h-7 w-7 shrink-0 object-contain"
                    />
                  ) : null}
                  <div>
                    <h2 className={Type.sectionHeading}>{country.title}</h2>
                    {country.desc ? (
                      <p className="mt-1 max-w-3xl text-xs leading-relaxed text-zinc-400">
                        {country.desc}
                      </p>
                    ) : null}
                  </div>
                </div>
                <span className={Type.monoSmall}>{country.areas.length} Areas</span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {country.areas.map((area) => (
                  <Link
                    key={area.areaId}
                    to={`/archive/areas/${area.areaId}`}
                    className="group flex items-center justify-between gap-2 rounded border border-zinc-800 bg-[#09090b] px-3 py-2.5 text-xs transition-colors hover:border-amber-500/50"
                  >
                    <span className="font-medium text-zinc-100 group-hover:text-amber-200">
                      {area.title}
                    </span>
                    <ArrowRight
                      size={12}
                      className="shrink-0 text-zinc-500 group-hover:text-amber-300"
                    />
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}

      {archive && tab === 'achievements' ? (
        <div className="space-y-6">
          {archive.achievements.map((cat) => (
            <section
              key={cat.id}
              className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2.5">
                  {cat.iconUrl ? (
                    <AssetImage
                      src={cat.iconUrl}
                      alt={cat.name}
                      fallbackText={cat.name}
                      width={24}
                      height={24}
                      className="h-6 w-6 object-contain"
                    />
                  ) : null}
                  <h2 className={Type.sectionHeading}>{cat.name}</h2>
                  {cat.achievementCount ? (
                    <span className={Type.monoSmall}>
                      {cat.achievementCount} Achievements
                    </span>
                  ) : null}
                </div>
                <Link
                  to={`/archive/achievements/${cat.id}`}
                  className="inline-flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
                >
                  <span>View All in Category</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {cat.groups.map((grp) => (
                  <Link
                    key={grp.id}
                    to={`/archive/achievements/${cat.id}?group=${grp.id}`}
                    className="flex items-center justify-between gap-2.5 rounded border border-zinc-800 bg-[#09090b] px-3 py-2 text-xs transition-colors hover:border-zinc-600"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {grp.iconUrl ? (
                        <AssetImage
                          src={grp.iconUrl}
                          alt={grp.name}
                          fallbackText={grp.name}
                          width={22}
                          height={22}
                          className="h-5.5 w-5.5 shrink-0 object-contain"
                        />
                      ) : null}
                      <span className="truncate text-zinc-200">{grp.name}</span>
                    </span>
                    {grp.achievementCount ? (
                      <span className="shrink-0 font-mono text-[11px] text-zinc-500 tabular-nums">
                        {grp.achievementCount}
                      </span>
                    ) : null}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}

      {archive && tab === 'stories' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-[#111114] p-4">
            <span className={Type.bodyMuted}>
              Every story arc and quest dialogue transcript is archived on dedicated reader pages.
            </span>
            <Link
              to="/archive/stories"
              className="inline-flex items-center gap-1.5 rounded bg-amber-400 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-amber-300"
            >
              <span>Browse All {totalStories} Story Quests</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {archive.stories.map((st) => (
              <div
                key={st.typeId}
                className="flex flex-col justify-between gap-5 rounded-lg border border-zinc-800 bg-[#111114] p-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                    <h2 className={Type.sectionHeading}>{st.typeName}</h2>
                    <span className={Type.monoSmall}>{st.count} Quests</span>
                  </div>
                  <div className="space-y-4 py-1">
                    {st.groups.slice(0, 6).map((g) => (
                      <div key={g.name} className="space-y-2">
                        <div className="text-xs font-medium text-zinc-300">{g.name}</div>
                        <div className="flex flex-wrap gap-2">
                          {g.stories.slice(0, 6).map((q) => (
                            <Link
                              key={q.id}
                              to={`/archive/stories/${q.id}`}
                              className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1 text-[11px] text-zinc-300 hover:border-amber-500/50 hover:text-amber-200"
                            >
                              {q.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Link
                  to={`/archive/stories?type=${st.typeId}`}
                  className="inline-flex items-center gap-1 border-t border-zinc-800/80 pt-3 text-xs font-medium text-amber-300 hover:text-amber-200"
                >
                  <span>Open all {st.typeName} quests</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {archive && tab === 'records' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              to: '/archive/entries/lore',
              title: 'Information',
              count: visibleInfoEntries.length,
              unit: 'entries',
              desc: 'Readable Solaris-3 documents, story stills, city archives, research memos, and field survey records.',
              icon: BookOpenText,
            },
            {
              to: '/archive/entries/loading',
              title: 'Loading Screens',
              count: visibleLoadingScreens,
              unit: 'screens',
              desc: 'Official Solaris-3 loading screen artwork paired with world lore summaries and loading tips.',
              icon: ImageIcon,
            },
            {
              to: '/archive/entries/terms',
              title: 'Glossary & Combat Terms',
              count: visibleTerms.length,
              unit: 'terms',
              desc: 'Full dictionary of Wuthering Waves mechanics, Resonance statuses, and world terminology.',
              icon: Compass,
            },
            {
              to: '/archive/entries/namecards',
              title: 'Sigils & Namecards',
              count: visibleNamecards.length,
              unit: 'cards',
              desc: 'Complete gallery of profile sigils and event/character affinity namecards.',
              icon: Trophy,
            },
            {
              to: '/archive/entries/titles',
              title: 'Player Titles',
              count: visibleTitles.length,
              unit: 'titles',
              desc: 'All unlockable profile titles and decorative nameplates.',
              icon: Medal,
            },
            {
              to: '/archive/entries/phone',
              title: 'WavesLine Communicator',
              count: visiblePhoneChats.length,
              unit: 'threads',
              desc: 'Resonator group chats, direct messages, sticker icons, and dialogue attachments.',
              icon: ChatDots,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="group flex flex-col justify-between gap-4 rounded-lg border border-zinc-800 bg-[#111114] p-5 transition-colors hover:border-zinc-600"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Icon size={20} className="text-amber-300" />
                    <span className={Type.monoSmall}>
                      {card.count} {card.unit}
                    </span>
                  </div>
                  <h2 className={Type.sectionHeading}>{card.title}</h2>
                  <p className={Type.bodyMuted}>{card.desc}</p>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 group-hover:text-amber-200">
                  <span>Browse Full Collection</span>
                  <ArrowRight size={13} />
                </div>
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

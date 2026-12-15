import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import {
  ArrowLeft,
  CaretLeft,
  CaretRight,
  DownloadSimple,
  ShareNetwork,
} from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import {
  AttributeBadge,
  RarityBadge,
  WeaponTypeBadge,
} from '../../components/ui/AttributeBadge.tsx';
import { BetaHiddenNotice } from '../../components/ui/BetaHiddenNotice.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { ShaderBackdrop } from '../../components/ui/ShaderBackdrop.tsx';
import { db } from '../../db/schema.ts';
import {
  useEchoesCatalog,
  useResonatorsCatalog,
  useSonataSetsCatalog,
  useWeaponsCatalog,
} from '../../hooks/useCatalogData.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { ATTRIBUTE_META } from '../../lib/attributes.ts';
import { decodeShareParam } from '../../lib/shareCodec.ts';
import { Type } from '../../styles/Type.ts';
import type {
  Rarity,
  ResonatorDossierBundle,
  ResonatorGalleryImage,
} from '../../types/game.ts';
import { useArchiveBundle } from '../archive/archiveHelpers.tsx';
import { BuildsTab } from './BuildsTab.tsx';
import { ForteSkillsTab } from './ForteSkillsTab.tsx';
import { ResonatorLevelPanel } from './ResonatorLevelPanel.tsx';
import { RotationsTab } from './RotationsTab.tsx';

type DetailTab = 'forte' | 'builds' | 'rotations';

function parseDetailTab(raw: string | null, fallback: DetailTab): DetailTab {
  if (raw === 'forte' || raw === 'builds' || raw === 'rotations') return raw;
  return fallback;
}

function ResonatorImageCarousel({
  name,
  rarity,
  isBeta,
  slides,
}: {
  name: string;
  rarity: Rarity;
  isBeta?: boolean;
  slides: ResonatorGalleryImage[];
}) {
  const [index, setIndex] = useState(0);
  const safeIndex = slides.length > 0 ? index % slides.length : 0;
  const activeSlide = slides[safeIndex];

  const handlePrev = () => {
    if (slides.length <= 1) return;
    setIndex((i) => (i - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    if (slides.length <= 1) return;
    setIndex((i) => (i + 1) % slides.length);
  };

  return (
    <div className="relative flex min-h-[360px] items-center justify-center border-b border-zinc-800/80 sm:min-h-[440px]">
      {slides.length > 0 ? (
        <div className="asset-wrapper w-full overflow-hidden" onContextMenu={(e) => e.preventDefault()}>
          <div
            className="flex transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(-${safeIndex * 100}%)` }}
          >
            {slides.map((slide) => (
              <div
                key={slide.url}
                className="asset-wrapper flex w-full shrink-0 items-center justify-center p-3"
                onContextMenu={(e) => e.preventDefault()}
              >
                <AssetImage
                  src={slide.url}
                  alt={`${name} — ${slide.label}`}
                  fallbackText={name}
                  width={380}
                  height={440}
                  fit="contain"
                  className="h-[360px] w-full object-contain sm:h-[430px]"
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {isBeta ? (
        <div className="pointer-events-none absolute top-3 left-3 rounded border border-cyan-500/50 bg-[#09090b]/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
          BETA
        </div>
      ) : null}

      <div className="pointer-events-none absolute top-3 right-3 rounded border border-zinc-800 bg-[#09090b]/85 px-2 py-1">
        <RarityBadge rarity={rarity} size={13} />
      </div>

      {slides.length > 1 ? (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous character image"
            className="absolute top-1/2 left-2.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md border border-zinc-700 bg-[#09090b]/85 text-zinc-200 transition-colors hover:border-amber-400/70 hover:text-amber-200 sm:h-9 sm:w-9"
          >
            <CaretLeft size={16} weight="bold" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next character image"
            className="absolute top-1/2 right-2.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md border border-zinc-700 bg-[#09090b]/85 text-zinc-200 transition-colors hover:border-amber-400/70 hover:text-amber-200 sm:h-9 sm:w-9"
          >
            <CaretRight size={16} weight="bold" />
          </button>

          <div className="pointer-events-none absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2">
            <span className="min-w-0 break-words rounded border border-zinc-800 bg-[#09090b]/85 px-2 py-0.5 text-[11px] text-zinc-200">
              {activeSlide?.label ?? 'Portrait'}
            </span>
            <span className="rounded border border-zinc-800 bg-[#09090b]/85 px-2 py-0.5 font-mono text-[11px] text-zinc-300 tabular-nums">
              {safeIndex + 1} / {slides.length}
            </span>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function ResonatorDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const shareToken = searchParams.get('share');
  const decodedShare = decodeShareParam(shareToken);

  const defaultTab: DetailTab =
    decodedShare?.kind === 'build'
      ? 'builds'
      : decodedShare?.kind === 'rotation'
        ? 'rotations'
        : 'forte';
  const tab = parseDetailTab(searchParams.get('tab'), defaultTab);

  const [importedNotice, setImportedNotice] = useState<string | null>(null);

  const setTab = (next: DetailTab) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', next);
    setSearchParams(nextParams, { replace: true });
  };

  const { showBeta } = useBetaMode();
  const allResonatorsRaw = useResonatorsCatalog();
  const weaponsRaw = useWeaponsCatalog();
  const echoesRaw = useEchoesCatalog();
  const sonataSetsRaw = useSonataSetsCatalog();
  const resonator = slug && allResonatorsRaw
    ? allResonatorsRaw.find((item) => item.slug === slug)
    : undefined;

  const isBetaBlocked = Boolean(resonator?.isBeta && !showBeta);

  const dossierState = useArchiveBundle<ResonatorDossierBundle>(
    resonator && !isBetaBlocked ? `/data/v1/characters/${resonator.id}.json` : null
  );

  // memo: expensive over full catalog
  const allResonators = useMemo(
    () => filterBetaVisible(allResonatorsRaw ?? [], showBeta),
    [allResonatorsRaw, showBeta]
  );
  // memo: expensive over full catalog
  const weapons = useMemo(
    () => filterBetaVisible(weaponsRaw ?? [], showBeta),
    [weaponsRaw, showBeta]
  );
  // memo: expensive over full catalog
  const echoes = useMemo(
    () => filterBetaVisible(echoesRaw ?? [], showBeta),
    [echoesRaw, showBeta]
  );
  // memo: expensive over full catalog
  const sonataSets = useMemo(
    () => filterBetaVisible(sonataSetsRaw ?? [], showBeta),
    [sonataSetsRaw, showBeta]
  );

  useDocumentMeta(
    resonator && !isBetaBlocked ? `${resonator.name} Build & Skills — WooWa` : 'Resonator — WooWa',
    resonator && !isBetaBlocked
      ? `${resonator.name} (${resonator.attribute} ${resonator.weaponType}) Lv. 1-10 Forte multipliers, builds, Echo setup, team rotations, and character dossier.`
      : 'Wuthering Waves Resonator details and build planner.'
  );

  if (resonator === undefined && allResonatorsRaw === undefined) {
    return <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6" aria-busy="true" />;
  }

  if (isBetaBlocked) {
    return (
      <BetaHiddenNotice
        title={`${resonator.name} is Beta Content`}
        description="This Resonator belongs to unreleased Beta data and is hidden while Beta Content is turned off in Settings."
        backTo="/resonators"
        backLabel="Back to Resonators"
      />
    );
  }

  if (!resonator) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-12 sm:px-6">
        <h1 className={Type.pageTitle}>Resonator Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('/resonators')}
          className="inline-flex items-center gap-1.5 text-sm text-amber-300 hover:text-amber-200"
        >
          <ArrowLeft size={15} />
          <span>Back to Resonators</span>
        </button>
      </div>
    );
  }

  const attrMeta = ATTRIBUTE_META[resonator.attribute];
  const dossier = dossierState.data;
  const tags = (resonator.profile?.tags ?? []).map((t) =>
    typeof t === 'string' ? { name: t } : t
  );

  const gallerySlides: ResonatorGalleryImage[] = [];
  const seenSlideUrls = new Set<string>();
  const baseGallery =
    resonator.galleryImages && resonator.galleryImages.length > 0
      ? resonator.galleryImages
      : [
          {
            label: 'Portrait',
            url: resonator.portraitUrl || resonator.iconUrl,
          },
        ];
  for (const g of baseGallery) {
    if (!g.url || seenSlideUrls.has(g.url)) continue;
    seenSlideUrls.add(g.url);
    gallerySlides.push(g);
  }
  for (const skin of dossier?.skins ?? []) {
    const url = skin.previewUrl;
    if (!url || seenSlideUrls.has(url)) continue;
    seenSlideUrls.add(url);
    gallerySlides.push({ label: skin.name, url });
  }

  const handleImportShared = async () => {
    if (!decodedShare) return;
    const now = new Date().toISOString();
    if (decodedShare.kind === 'build') {
      await db.userBuilds.put({
        ...decodedShare.data,
        id: crypto.randomUUID(),
        resonatorId: resonator.id,
        createdAt: now,
        updatedAt: now,
      });
      setTab('builds');
      setImportedNotice(`Imported shared build "${decodedShare.data.name}" into your local WooWa cache.`);
    } else {
      await db.userRotations.put({
        ...decodedShare.data,
        id: crypto.randomUUID(),
        resonatorId: resonator.id,
        createdAt: now,
        updatedAt: now,
      });
      setTab('rotations');
      setImportedNotice(`Imported shared rotation "${decodedShare.data.name}" into your local WooWa cache.`);
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('share');
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => {
            const historyState = window.history.state as { idx?: number } | null;
            if (historyState && typeof historyState.idx === 'number' && historyState.idx > 0) {
              navigate(-1);
            } else {
              navigate('/resonators');
            }
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100"
        >
          <ArrowLeft size={14} />
          <span>Back to Resonators</span>
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Column 1: Carousel Portrait, Bio, Affiliations, VA/Birthday & Combat Roles (independently scrollable & sticky on desktop) */}
        <aside className="lg:sticky lg:top-20 lg:col-span-4">
          <div className="relative overflow-hidden rounded-lg border border-zinc-800 bg-[#111114]">
            <ShaderBackdrop variant="attribute" colors={attrMeta.shaderColors} />

            <div className="relative lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:overscroll-contain">
              <ResonatorImageCarousel
                key={resonator.id}
                name={resonator.name}
                rarity={resonator.rarity}
                isBeta={resonator.isBeta}
                slides={gallerySlides}
              />

              <div className="relative space-y-3 p-5">
              <div>
                <h1 className={Type.pageTitle}>{resonator.name}</h1>
                {resonator.title ? (
                  <p className="mt-0.5 text-xs font-medium text-amber-300/90">{resonator.title}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <AttributeBadge
                  attribute={resonator.attribute}
                  iconUrl={resonator.elementIconUrl}
                />
                <WeaponTypeBadge
                  weaponType={resonator.weaponType}
                  iconUrl={resonator.weaponIconUrl}
                />
              </div>

              {resonator.description ? (
                <p className="text-xs leading-relaxed text-zinc-300">
                  {resonator.description}
                </p>
              ) : null}

              {/* Affiliations */}
              {resonator.profile &&
              (resonator.profile.country || resonator.profile.influence) ? (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-3 text-xs">
                  {resonator.profile.country ? (
                    <span className="rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-zinc-300">
                      {resonator.profile.country}
                    </span>
                  ) : null}
                  {resonator.profile.influence ? (
                    <span className="rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-zinc-300">
                      {resonator.profile.influence}
                    </span>
                  ) : null}
                </div>
              ) : null}

              {/* Birthday, Forte Talent & Voice Cast (under affiliations, before Combat Roles) */}
              {(resonator.profile?.birthday ||
                dossier?.talentName ||
                dossier?.voiceActors.en ||
                dossier?.voiceActors.jp ||
                dossier?.voiceActors.cn ||
                dossier?.voiceActors.ko) ? (
                <dl className="grid grid-cols-2 gap-2 border-t border-zinc-800/80 pt-3 text-xs">
                  {resonator.profile?.birthday ? (
                    <div className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1.5">
                      <dt className="text-[10px] text-zinc-500">Birthday</dt>
                      <dd className="font-mono text-zinc-200">{resonator.profile.birthday}</dd>
                    </div>
                  ) : null}
                  {dossier?.talentName ? (
                    <div className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1.5">
                      <dt className="text-[10px] text-zinc-500">Forte Talent</dt>
                      <dd className="break-words font-medium text-amber-300">{dossier.talentName}</dd>
                    </div>
                  ) : null}
                  {dossier?.voiceActors.en ? (
                    <div className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1.5">
                      <dt className="text-[10px] text-zinc-500">VA (EN)</dt>
                      <dd className="break-words text-zinc-200">{dossier.voiceActors.en}</dd>
                    </div>
                  ) : null}
                  {dossier?.voiceActors.jp ? (
                    <div className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1.5">
                      <dt className="text-[10px] text-zinc-500">VA (JP)</dt>
                      <dd className="break-words text-zinc-200">{dossier.voiceActors.jp}</dd>
                    </div>
                  ) : null}
                  {dossier?.voiceActors.cn ? (
                    <div className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1.5">
                      <dt className="text-[10px] text-zinc-500">VA (CN)</dt>
                      <dd className="break-words text-zinc-200">{dossier.voiceActors.cn}</dd>
                    </div>
                  ) : null}
                  {dossier?.voiceActors.ko ? (
                    <div className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1.5">
                      <dt className="text-[10px] text-zinc-500">VA (KR)</dt>
                      <dd className="break-words text-zinc-200">{dossier.voiceActors.ko}</dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}

              {tags.length > 0 ? (
                <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                  <span className={Type.label}>Combat Roles</span>
                  <div className="space-y-1.5">
                    {tags.map((tagObj) => (
                      <div
                        key={tagObj.name}
                        className="flex items-start gap-2.5 rounded-md border border-zinc-800 bg-[#09090b] px-3 py-2"
                      >
                        {tagObj.iconUrl ? (
                          <img
                            src={tagObj.iconUrl}
                            alt=""
                            width={20}
                            height={20}
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            className="pointer-events-none mt-0.5 h-5 w-5 shrink-0 object-contain"
                          />
                        ) : null}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium text-zinc-100">
                            {tagObj.name}
                          </div>
                          {tagObj.description ? (
                            <div className="text-[11px] leading-snug text-zinc-400">
                              {tagObj.description}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
              </div>
            </div>
          </div>
        </aside>

        {/* Column 2: Combat Roles Strip, Level Panel, Skills + Lore, Builds, Rotations */}
        <div className="space-y-6 lg:col-span-8">
          {decodedShare ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cyan-500/40 bg-cyan-950/25 px-4 py-3">
              <div className="flex items-center gap-2.5 text-sm text-cyan-100">
                <ShareNetwork size={18} className="shrink-0 text-cyan-300" />
                <span>
                  Shared {decodedShare.kind}:{' '}
                  <strong className="font-medium">{decodedShare.data.name}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleImportShared()}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-cyan-300"
              >
                <DownloadSimple size={14} weight="bold" />
                <span>Import to Local Storage</span>
              </button>
            </div>
          ) : null}

          {importedNotice ? (
            <div className="rounded-md border border-emerald-500/35 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-200">
              {importedNotice}
            </div>
          ) : null}

          {/* Combat Roles on top of Level Calculations */}
          {tags.length > 0 ? (
            <section className="hidden space-y-2.5 rounded-lg border border-zinc-800 bg-[#111114] p-4 lg:block">
              <span className={Type.label}>Combat Roles</span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {tags.map((tagObj) => (
                  <div
                    key={tagObj.name}
                    className="flex items-start gap-2.5 rounded-md border border-zinc-800 bg-[#09090b] px-3 py-2"
                  >
                    {tagObj.iconUrl ? (
                      <img
                        src={tagObj.iconUrl}
                        alt=""
                        width={20}
                        height={20}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className="pointer-events-none mt-0.5 h-5 w-5 shrink-0 object-contain"
                      />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-zinc-100">{tagObj.name}</div>
                      {tagObj.description ? (
                        <div className="text-[11px] leading-snug text-zinc-400">
                          {tagObj.description}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <ResonatorLevelPanel resonator={resonator} />

          <SegmentedControl
            ariaLabel="Resonator detail sections"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'forte', label: 'Forte & Skills' },
              { value: 'builds', label: 'Custom Builds' },
              { value: 'rotations', label: 'Team Rotations' },
            ]}
          />

          {tab === 'forte' ? (
            <ForteSkillsTab
              resonator={resonator}
              dossier={dossier}
              dossierLoading={dossierState.loading}
            />
          ) : null}
          {tab === 'builds' ? (
            <BuildsTab
              resonator={resonator}
              weapons={weapons}
              sonataSets={sonataSets}
              echoes={echoes}
            />
          ) : null}
          {tab === 'rotations' ? (
            <RotationsTab resonator={resonator} allResonators={allResonators} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

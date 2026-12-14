import { useState } from 'react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ResonatorDossierBundle } from '../../types/game.ts';

interface ResonatorDossierTabProps {
  dossier?: ResonatorDossierBundle | null;
  loading?: boolean;
}

export function ResonatorDossierTab({ dossier, loading }: ResonatorDossierTabProps) {
  const [section, setSection] = useState<'overview' | 'stories' | 'voices'>('overview');

  if (loading) {
    return (
      <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6">
        <p className={Type.bodyMuted}>Loading Resonator dossier & archive…</p>
      </div>
    );
  }

  if (!dossier) {
    return (
      <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6">
        <p className={Type.bodyMuted}>No extended dossier archive found for this Resonator.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview' as const, label: 'Reports, Outfits & Items' },
          { id: 'stories' as const, label: `Stories (${dossier.stories.length})` },
          { id: 'voices' as const, label: `Voice Lines (${dossier.voiceLines.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={cn(
              'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
              section === item.id
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                : 'border-zinc-800 bg-[#111114] text-zinc-300 hover:border-zinc-600'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === 'overview' ? (
        <div className="space-y-6">
          {(dossier.voiceActors.en ||
            dossier.voiceActors.jp ||
            dossier.voiceActors.cn ||
            dossier.voiceActors.ko ||
            dossier.talentName) ? (
            <section className="rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <h2 className={cn(Type.sectionHeading, 'mb-3')}>Identity & Voice Cast</h2>
              <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                {dossier.talentName ? (
                  <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
                    <dt className={Type.label}>Forte Talent</dt>
                    <dd className="mt-1 font-medium text-amber-300">{dossier.talentName}</dd>
                  </div>
                ) : null}
                {dossier.voiceActors.en ? (
                  <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
                    <dt className={Type.label}>Voice (EN)</dt>
                    <dd className="mt-1 font-medium text-zinc-100">{dossier.voiceActors.en}</dd>
                  </div>
                ) : null}
                {dossier.voiceActors.jp ? (
                  <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
                    <dt className={Type.label}>Voice (JP)</dt>
                    <dd className="mt-1 font-medium text-zinc-100">{dossier.voiceActors.jp}</dd>
                  </div>
                ) : null}
                {dossier.voiceActors.cn ? (
                  <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
                    <dt className={Type.label}>Voice (CN)</dt>
                    <dd className="mt-1 font-medium text-zinc-100">{dossier.voiceActors.cn}</dd>
                  </div>
                ) : null}
                {dossier.voiceActors.ko ? (
                  <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
                    <dt className={Type.label}>Voice (KR)</dt>
                    <dd className="mt-1 font-medium text-zinc-100">{dossier.voiceActors.ko}</dd>
                  </div>
                ) : null}
              </dl>
            </section>
          ) : null}

          {dossier.evaluationReport ? (
            <section className="space-y-2 rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <h2 className={Type.sectionHeading}>{dossier.evaluationReport.title}</h2>
              <div className="text-xs leading-relaxed text-zinc-300">
                <FormattedGameText text={dossier.evaluationReport.content} />
              </div>
            </section>
          ) : null}

          {dossier.overclockReport ? (
            <section className="space-y-2 rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <h2 className={Type.sectionHeading}>{dossier.overclockReport.title}</h2>
              <div className="text-xs leading-relaxed text-zinc-300">
                <FormattedGameText text={dossier.overclockReport.content} />
              </div>
            </section>
          ) : null}

          {dossier.goods.length > 0 ? (
            <section className="space-y-3">
              <h2 className={Type.sectionHeading}>Cherished Items</h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {dossier.goods.map((g) => (
                  <article
                    key={g.id}
                    className="flex items-start gap-3.5 rounded-lg border border-zinc-800 bg-[#111114] p-4"
                  >
                    {g.iconUrl ? (
                      <AssetImage
                        src={g.iconUrl}
                        alt={g.title}
                        fallbackText={g.title}
                        width={64}
                        height={64}
                        className="h-16 w-16 shrink-0 rounded border border-zinc-800 bg-[#09090b] p-1 object-contain"
                      />
                    ) : null}
                    <div className="min-w-0 space-y-1 text-xs">
                      <h3 className={Type.cardTitle}>{g.title}</h3>
                      <div className="leading-relaxed text-zinc-400">
                        <FormattedGameText text={g.content} />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {dossier.skins.length > 0 ? (
            <section className="space-y-3">
              <h2 className={Type.sectionHeading}>Outfits</h2>
              <div className="grid grid-cols-1 gap-5">
                {dossier.skins.map((skin) => (
                  <article
                    key={skin.id}
                    className="overflow-hidden rounded-lg border border-zinc-800 bg-[#111114]"
                  >
                    {skin.previewUrl || skin.iconUrl ? (
                      <div className="flex h-[480px] w-full items-center justify-center border-b border-zinc-800 bg-[#09090b] p-3 sm:h-[600px]">
                        <AssetImage
                          src={skin.previewUrl || skin.iconUrl}
                          alt={skin.name}
                          fallbackText={skin.name}
                          width={524}
                          height={720}
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : null}
                    <div className="space-y-1.5 p-5 text-xs">
                      <h3 className={Type.cardTitle}>{skin.name}</h3>
                      {skin.subtitle ? (
                        <div className="font-mono text-[11px] text-amber-300">{skin.subtitle}</div>
                      ) : null}
                      {skin.description ? (
                        <p className="leading-relaxed text-zinc-400">{skin.description}</p>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {section === 'stories' ? (
        <div className="space-y-4">
          {dossier.stories.map((st) => (
            <article
              key={st.id}
              className="space-y-2 rounded-lg border border-zinc-800 bg-[#111114] p-5"
            >
              <h2 className={Type.sectionHeading}>{st.title}</h2>
              <div className="text-xs leading-relaxed text-zinc-300">
                <FormattedGameText text={st.content} />
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {section === 'voices' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {dossier.voiceLines.map((wl) => (
            <article
              key={wl.id}
              className="space-y-1.5 rounded-lg border border-zinc-800 bg-[#111114] p-4"
            >
              <h2 className={Type.cardTitle}>{wl.title}</h2>
              <div className="text-xs leading-relaxed text-zinc-400">
                <FormattedGameText text={wl.content} />
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}

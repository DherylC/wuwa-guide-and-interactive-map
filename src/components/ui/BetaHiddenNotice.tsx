import { Link } from 'react-router';
import { ArrowLeft, Flask, GearSix } from '@phosphor-icons/react';
import { Type } from '../../styles/Type.ts';

interface BetaHiddenNoticeProps {
  title?: string;
  description?: string;
  backTo: string;
  backLabel: string;
}

export function BetaHiddenNotice({
  title = 'Beta Content Hidden',
  description = 'This entry belongs to unreleased Beta data. Enable Beta Content in Settings to view it.',
  backTo,
  backLabel,
}: BetaHiddenNoticeProps) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="space-y-4 rounded-lg border border-zinc-800 bg-[#111114] p-6">
        <div className="flex items-center gap-2.5 text-cyan-300">
          <Flask size={20} />
          <h1 className={Type.sectionHeading}>{title}</h1>
        </div>
        <p className={Type.bodyMuted}>{description}</p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-3.5 py-2 text-xs font-medium text-zinc-950 hover:bg-cyan-300"
          >
            <GearSix size={14} weight="bold" />
            <span>Enable Beta in Settings</span>
          </Link>
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#09090b] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            <ArrowLeft size={14} />
            <span>{backLabel}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

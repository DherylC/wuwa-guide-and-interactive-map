import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft } from '@phosphor-icons/react';
import { Type } from '../../styles/Type.ts';

export function useArchiveBundle<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(path));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!path) {
      setData(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(path)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
        return res.json() as Promise<T>;
      })
      .then((json) => {
        if (!cancelled) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load archive bundle.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [path]);

  return { data, loading, error };
}

interface ArchiveBackHeaderProps {
  title: string;
  backTo?: string;
  backLabel?: string;
  badge?: string;
}

export function ArchiveBackHeader({
  title,
  backTo = '/archive',
  backLabel = 'Back',
  badge,
}: ArchiveBackHeaderProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    const historyState = window.history.state as { idx?: number } | null;
    if (historyState && typeof historyState.idx === 'number' && historyState.idx > 0) {
      navigate(-1);
    } else {
      navigate(backTo);
    }
  };

  return (
    <div className="space-y-3 border-b border-zinc-800 pb-4">
      <button
        type="button"
        onClick={handleBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100"
      >
        <ArrowLeft size={14} />
        <span>{backLabel}</span>
      </button>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={Type.pageTitle}>{title}</h1>
        {badge ? (
          <span className="rounded border border-zinc-800 bg-[#111114] px-2.5 py-1 font-mono text-xs text-amber-300">
            {badge}
          </span>
        ) : null}
      </div>
    </div>
  );
}

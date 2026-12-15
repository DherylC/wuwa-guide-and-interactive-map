import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft } from '@phosphor-icons/react';
import { getCachedBundle, loadBundle } from '../../lib/bundleCache.ts';
import { Type } from '../../styles/Type.ts';

interface BundleState<T> {
  path: string | null;
  data: T | null;
  loading: boolean;
  error: string | null;
}

export function useArchiveBundle<T>(path: string | null) {
  const [state, setState] = useState<BundleState<T>>(() => {
    const cached = path ? getCachedBundle<T>(path) : undefined;
    return {
      path,
      data: cached ?? null,
      loading: Boolean(path) && cached === undefined,
      error: null,
    };
  });

  useEffect(() => {
    if (!path) {
      setState({ path: null, data: null, loading: false, error: null });
      return;
    }
    const cached = getCachedBundle<T>(path);
    if (cached !== undefined) {
      setState({ path, data: cached, loading: false, error: null });
      return;
    }

    let cancelled = false;
    setState((prev) =>
      prev.path === path
        ? { ...prev, loading: true, error: null }
        : { path, data: null, loading: true, error: null }
    );

    loadBundle<T>(path)
      .then((json) => {
        if (!cancelled) {
          setState({ path, data: json, loading: false, error: null });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            path,
            data: null,
            loading: false,
            error: err instanceof Error ? err.message : 'Unable to load archive bundle.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [path]);

  const cached = path ? getCachedBundle<T>(path) : undefined;
  const stateMatches = state.path === path;
  const data = cached ?? (stateMatches ? state.data : null);
  const loading = Boolean(path) && cached === undefined && (stateMatches ? state.loading : true);
  const error = stateMatches ? state.error : null;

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

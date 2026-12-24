import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AppShell } from './components/layout/AppShell.tsx';
import { EchoModalProvider } from './components/ui/EchoModalContext.tsx';
import { EnemyModalProvider } from './components/ui/EnemyModalContext.tsx';
import { ErrorBoundary } from './components/ui/ErrorBoundary.tsx';
import { ItemModalProvider } from './components/ui/ItemModalContext.tsx';
import { TermModalProvider } from './components/ui/TermModalContext.tsx';
import { useGameDataSync } from './db/sync.ts';
import { useAssetProtection } from './hooks/useAssetProtection.ts';
import { useScrollRestoration } from './hooks/useScrollRestoration.ts';
import { HomePage } from './features/home/HomePage.tsx';
import { ResonatorsPage } from './features/resonators/ResonatorsPage.tsx';
import { ResonatorDetailPage } from './features/resonators/ResonatorDetailPage.tsx';
import { Type } from './styles/Type.ts';

const CompendiumPage = lazy(() =>
  import('./features/compendium/CompendiumPage.tsx').then((m) => ({
    default: m.CompendiumPage,
  }))
);
const ArchivePage = lazy(() =>
  import('./features/archive/ArchivePage.tsx').then((m) => ({
    default: m.ArchivePage,
  }))
);
const ToaSeasonPage = lazy(() =>
  import('./features/archive/ToaSeasonPage.tsx').then((m) => ({
    default: m.ToaSeasonPage,
  }))
);
const WhiwaSeasonPage = lazy(() =>
  import('./features/archive/WhiwaSeasonPage.tsx').then((m) => ({
    default: m.WhiwaSeasonPage,
  }))
);
const DpMatrixPage = lazy(() =>
  import('./features/archive/DpMatrixPage.tsx').then((m) => ({
    default: m.DpMatrixPage,
  }))
);
const FotgPage = lazy(() =>
  import('./features/archive/FotgPage.tsx').then((m) => ({
    default: m.FotgPage,
  }))
);
const AreaReportPage = lazy(() =>
  import('./features/archive/AreaReportPage.tsx').then((m) => ({
    default: m.AreaReportPage,
  }))
);
const AchievementCategoryPage = lazy(() =>
  import('./features/archive/AchievementCategoryPage.tsx').then((m) => ({
    default: m.AchievementCategoryPage,
  }))
);
const StoryReaderPage = lazy(() =>
  import('./features/archive/StoryReaderPage.tsx').then((m) => ({
    default: m.StoryReaderPage,
  }))
);
const ArchiveCollectionPage = lazy(() =>
  import('./features/archive/ArchiveCollectionPage.tsx').then((m) => ({
    default: m.ArchiveCollectionPage,
  }))
);
const SolarisMapPage = lazy(() =>
  import('./features/map/SolarisMapPage.tsx').then((m) => ({
    default: m.SolarisMapPage,
  }))
);
const ConvenePage = lazy(() =>
  import('./features/convene/ConvenePage.tsx').then((m) => ({
    default: m.ConvenePage,
  }))
);
const TacetSimPage = lazy(() =>
  import('./features/tacet/TacetSimPage.tsx').then((m) => ({
    default: m.TacetSimPage,
  }))
);
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage.tsx').then((m) => ({
    default: m.SettingsPage,
  }))
);

function RouteLoadingFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <p className={Type.bodyMuted}>Loading module…</p>
    </div>
  );
}

export function App() {
  const syncState = useGameDataSync();
  useScrollRestoration();
  useAssetProtection();

  return (
    <ErrorBoundary fallbackTitle="WooWa encountered a rendering error">
      <TermModalProvider>
        <ItemModalProvider>
          <EchoModalProvider>
            <EnemyModalProvider>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                <Route element={<AppShell syncState={syncState} />}>
                  <Route index element={<HomePage />} />
                  <Route path="resonators" element={<ResonatorsPage />} />
                  <Route path="resonators/:slug" element={<ResonatorDetailPage />} />
                  <Route path="compendium" element={<CompendiumPage />} />
                  <Route path="archive" element={<ArchivePage />} />
                  <Route path="archive/toa/:seasonId" element={<ToaSeasonPage />} />
                  <Route path="archive/whiwa/:seasonId" element={<WhiwaSeasonPage />} />
                  <Route path="archive/dpmatrix/:season" element={<DpMatrixPage />} />
                  <Route path="archive/fotg/:id" element={<FotgPage />} />
                  <Route path="archive/areas/:id" element={<AreaReportPage />} />
                  <Route
                    path="archive/achievements/:categoryId"
                    element={<AchievementCategoryPage />}
                  />
                  <Route path="archive/stories" element={<StoryReaderPage />} />
                  <Route path="archive/stories/:storyId" element={<StoryReaderPage />} />
                  <Route path="archive/entries/:kind" element={<ArchiveCollectionPage />} />
                  <Route path="map" element={<SolarisMapPage />} />
                  <Route
                    path="convene"
                    element={
                      <ConvenePage syncState={syncState} onResync={syncState.resync} />
                    }
                  />
                  <Route path="tacet-sim" element={<TacetSimPage />} />
                  <Route
                    path="settings"
                    element={
                      <SettingsPage syncState={syncState} onResync={syncState.resync} />
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </Suspense>
            </EnemyModalProvider>
          </EchoModalProvider>
        </ItemModalProvider>
      </TermModalProvider>
    </ErrorBoundary>
  );
}

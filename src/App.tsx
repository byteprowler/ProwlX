import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ExperienceProvider } from '@/src/context/ExperienceContext';
import { CursorProvider } from '@/src/context/CursorContext';
import { MainLayout } from '@/src/layouts/MainLayout';
import { ErrorBoundary } from '@/src/components/common/ErrorBoundary';
import { ContextCursor } from '@/src/components/interaction/ContextCursor';
import { UniverseFallback } from '@/src/three/UniverseFallback';
import { DevSceneDiagnostics } from '@/src/three/director/sceneDebug';
import { useMarketData } from '@/src/hooks/useMarketData';

import { HomePage } from '@/src/pages/HomePage';

const loadUniverseCanvas = () =>
  import('@/src/three/UniverseCanvas').then((m) => ({
    default: m.UniverseCanvas,
  }));
const loadExchangePage = () =>
  import('@/src/pages/ExchangePage').then((m) => ({ default: m.ExchangePage }));
const loadGiftCardsPage = () =>
  import('@/src/pages/GiftCardMarketplacePage').then((m) => ({
    default: m.GiftCardMarketplacePage,
  }));
const loadMarketsPage = () =>
  import('@/src/pages/MarketExplorerPage').then((m) => ({
    default: m.MarketExplorerPage,
  }));
const loadAboutPage = () =>
  import('@/src/pages/AboutPage').then((m) => ({ default: m.AboutPage }));
const loadContactPage = () =>
  import('@/src/pages/ContactPage').then((m) => ({ default: m.ContactPage }));
const loadFaqPage = () =>
  import('@/src/pages/FaqPage').then((m) => ({ default: m.FaqPage }));
const loadTermsPage = () =>
  import('@/src/pages/TermsPage').then((m) => ({ default: m.TermsPage }));
const loadPrivacyPage = () =>
  import('@/src/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage }));
const loadNotFoundPage = () =>
  import('@/src/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }));
const ComponentShowcasePage = import.meta.env.DEV
  ? lazy(() =>
      import('@/src/pages/ComponentShowcasePage').then((m) => ({
        default: m.ComponentShowcasePage,
      }))
    )
  : null;

const preloadedPaths = new Set<string>();

export function preloadRouteForPath(pathname: string): void {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  if (clean === '/' || preloadedPaths.has(clean)) return;
  preloadedPaths.add(clean);

  if (clean.startsWith('/exchange')) void loadExchangePage();
  else if (clean.startsWith('/gift-cards')) void loadGiftCardsPage();
  else if (clean.startsWith('/markets')) void loadMarketsPage();
  else if (clean.startsWith('/about')) void loadAboutPage();
  else if (clean.startsWith('/contact')) void loadContactPage();
  else if (clean.startsWith('/faq')) void loadFaqPage();
  else if (clean.startsWith('/terms')) void loadTermsPage();
  else if (clean.startsWith('/privacy')) void loadPrivacyPage();
}

// Lazy load persistent WebGL Universe + secondary route views
const UniverseCanvas = lazy(loadUniverseCanvas);
const ExchangePage = lazy(loadExchangePage);
const GiftCardMarketplacePage = lazy(loadGiftCardsPage);
const MarketExplorerPage = lazy(loadMarketsPage);
const AboutPage = lazy(loadAboutPage);
const ContactPage = lazy(loadContactPage);
const FaqPage = lazy(loadFaqPage);
const TermsPage = lazy(loadTermsPage);
const PrivacyPage = lazy(loadPrivacyPage);
const NotFoundPage = lazy(loadNotFoundPage);

const RouteFallback: React.FC = () => (
  <div
    className="flex min-h-[60vh] items-center justify-center px-4"
    aria-busy="true"
  >
    <p className="text-xs tracking-widest text-[#8D899E]">Preparing stage…</p>
  </div>
);

import { computeConstellationMetrics } from '@/src/services/constellationMetrics';
import { useExperience } from '@/src/context/ExperienceContext';
import { MarketFeedState } from '@/src/types';

const MarketTelemetryBridge: React.FC<{ market: MarketFeedState }> = ({ market }) => {
  const { marketMetricsRef } = useExperience();
  React.useEffect(() => {
    marketMetricsRef.current = computeConstellationMetrics(market.prices);
  }, [market.prices, marketMetricsRef]);
  return null;
};

export default function App() {
  const { market, refresh } = useMarketData();

  React.useEffect(() => {
    const warmPrimaryRoutes = () => {
      preloadRouteForPath('/exchange');
      preloadRouteForPath('/gift-cards');
      preloadRouteForPath('/markets');
    };
    const timer = window.setTimeout(warmPrimaryRoutes, 900);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <ExperienceProvider>
        <MarketTelemetryBridge market={market} />
        <BrowserRouter>
          <CursorProvider>
            {/* Persistent Full-Viewport WebGL Universe */}
            <ErrorBoundary fallback={<UniverseFallback />}>
              <Suspense fallback={<UniverseFallback />}>
                <UniverseCanvas />
              </Suspense>
            </ErrorBoundary>

            {/* Integrated HTML / React Interface Layer */}
            <ErrorBoundary>
              <MainLayout>
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route
                      path="/"
                      element={
                        <HomePage
                          market={market}
                          onRefreshMarket={() => void refresh(true)}
                        />
                      }
                    />
                    <Route
                      path="/exchange"
                      element={<ExchangePage market={market} />}
                    />
                    <Route
                      path="/gift-cards"
                      element={<GiftCardMarketplacePage />}
                    />
                    <Route
                      path="/markets"
                      element={
                        <MarketExplorerPage
                          market={market}
                          onRefresh={() => void refresh(true)}
                        />
                      }
                    />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/faq" element={<FaqPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    {import.meta.env.DEV && ComponentShowcasePage && (
                      <Route path="/_showcase" element={<ComponentShowcasePage />} />
                    )}
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </MainLayout>
            </ErrorBoundary>

            <ErrorBoundary fallback={null}>
              <ContextCursor />
            </ErrorBoundary>
            <DevSceneDiagnostics />
          </CursorProvider>
        </BrowserRouter>
      </ExperienceProvider>
    </MotionConfig>
  );
}

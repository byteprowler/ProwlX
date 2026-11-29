import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ExperienceProvider } from '@/src/context/ExperienceContext';
import { MainLayout } from '@/src/layouts/MainLayout';
import { ErrorBoundary } from '@/src/components/common/ErrorBoundary';
import { UniverseFallback } from '@/src/three/UniverseFallback';
import { DevSceneDiagnostics } from '@/src/three/director/sceneDebug';
import { useMarketData } from '@/src/hooks/useMarketData';

// Lazy load persistent WebGL Universe + route views
const UniverseCanvas = lazy(() =>
  import('@/src/three/UniverseCanvas').then((m) => ({
    default: m.UniverseCanvas,
  }))
);

const HomePage = lazy(() =>
  import('@/src/pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const ExchangePage = lazy(() =>
  import('@/src/pages/ExchangePage').then((m) => ({ default: m.ExchangePage }))
);
const GiftCardMarketplacePage = lazy(() =>
  import('@/src/pages/GiftCardMarketplacePage').then((m) => ({
    default: m.GiftCardMarketplacePage,
  }))
);
const MarketExplorerPage = lazy(() =>
  import('@/src/pages/MarketExplorerPage').then((m) => ({
    default: m.MarketExplorerPage,
  }))
);
const AboutPage = lazy(() =>
  import('@/src/pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('@/src/pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const FaqPage = lazy(() =>
  import('@/src/pages/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const TermsPage = lazy(() =>
  import('@/src/pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const PrivacyPage = lazy(() =>
  import('@/src/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const NotFoundPage = lazy(() =>
  import('@/src/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const RouteFallback: React.FC = () => (
  <div className="flex min-h-[60vh] items-center justify-center px-4">
    <p className="text-xs tracking-widest text-[#8D899E]">Loading view…</p>
  </div>
);

export default function App() {
  const { market, refresh } = useMarketData();

  return (
    <MotionConfig reducedMotion="user">
      <ExperienceProvider>
        <BrowserRouter>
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
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </MainLayout>
          </ErrorBoundary>

          <DevSceneDiagnostics />
        </BrowserRouter>
      </ExperienceProvider>
    </MotionConfig>
  );
}

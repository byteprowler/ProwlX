import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ProwlXLogo } from '@/src/components/brand/ProwlXLogo';
import { MagneticButton } from '@/src/components/common/MagneticButton';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { useExperience } from '@/src/context/ExperienceContext';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { preloadRouteForPath } from '@/src/App';
import { DirectionalText } from '@/src/components/typography';

const NAV_ITEMS = [
  { label: 'Universe', path: '/' },
  { label: 'Exchange', path: '/exchange' },
  { label: 'Gift Cards', path: '/gift-cards' },
  { label: 'Markets', path: '/markets' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

function toNdcRect(rect: DOMRect) {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  return {
    minX: (rect.left / w) * 2 - 1,
    maxX: (rect.right / w) * 2 - 1,
    minY: -((rect.bottom / h) * 2 - 1),
    maxY: -((rect.top / h) * 2 - 1),
  };
}

export const FloatingNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { stage, setProtectedZone, mobileMenuOpen, setMobileMenuOpen } =
    useExperience();
  const [scrolled, setScrolled] = useState(false);

  const brandRef = useRef<HTMLAnchorElement>(null);
  const navPillRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  // Close mobile drawer automatically on route changes (including browser Back/Forward)
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search, setMobileMenuOpen]);

  // Manage body scroll lock, Escape key dismissal, and focus restoration
  useEffect(() => {
    if (!mobileMenuOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        menuTriggerRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [mobileMenuOpen, setMobileMenuOpen]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    const updateZones = () => {
      if (brandRef.current) {
        setProtectedZone('nav-brand', toNdcRect(brandRef.current.getBoundingClientRect()));
      }
      if (navPillRef.current && window.innerWidth >= 1024) {
        setProtectedZone('nav-pill', toNdcRect(navPillRef.current.getBoundingClientRect()));
      } else {
        setProtectedZone('nav-pill', null);
      }
    };

    onScroll();
    updateZones();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateZones, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateZones);
      setProtectedZone('nav-brand', null);
      setProtectedZone('nav-pill', null);
    };
  }, [setProtectedZone]);

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const handleNavSelection = (path: string) => {
    setMobileMenuOpen(false);
    if (location.pathname === path) {
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    }
  };

  const primaryActionPath = stage === 'giftcards' ? '/gift-cards' : '/exchange';
  const primaryActionLabel = stage === 'giftcards' ? 'Buy Cards' : 'Start Trade';

  const mobileDrawer =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.2 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    setMobileMenuOpen(false);
                  }
                }}
                className="pointer-events-auto fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto overscroll-contain bg-[#05040A]/96 backdrop-blur-xl px-6 pb-8 pt-6 lg:hidden"
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation"
              >
                {/* Drawer Header with Brand Home Link + Close Button */}
                <div className="flex items-center justify-between gap-4">
                  <Link
                    to="/"
                    data-cursor="navigation"
                    data-cursor-label="Home"
                    onClick={() => handleNavSelection('/')}
                    className="inline-flex min-h-[44px] items-center rounded-full px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]"
                    aria-label="ProwlX Home"
                  >
                    <ProwlXLogo size={26} tone="violet" />
                  </Link>

                  <button
                    type="button"
                    data-cursor="navigation"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#E8E8F0] transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {/* Primary Mobile Routes */}
                <nav
                  aria-label="Mobile routes"
                  className="my-6 flex flex-col gap-1.5"
                >
                  {NAV_ITEMS.map((item, idx) => {
                    const active = isActive(item.path);
                    return (
                      <motion.div
                        key={item.path}
                        initial={reducedMotion ? false : { opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          delay: reducedMotion ? 0 : idx * 0.03,
                          duration: reducedMotion ? 0 : 0.24,
                        }}
                      >
                        <Link
                          to={item.path}
                          data-cursor="navigation"
                          onPointerEnter={() => preloadRouteForPath(item.path)}
                          onFocus={() => preloadRouteForPath(item.path)}
                          onClick={() => handleNavSelection(item.path)}
                          aria-current={active ? 'page' : undefined}
                          className={`flex min-h-[48px] items-center justify-between rounded-2xl px-4 py-2 font-display text-2xl font-semibold tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] sm:text-3xl ${
                            active
                              ? 'bg-white/[0.06] text-[#C084FC]'
                              : 'text-[#E8E8F0] hover:bg-white/[0.04] hover:text-white'
                          }`}
                        >
                          <span>{item.label}</span>
                          {active && (
                            <span
                              className="h-2 w-2 rounded-full bg-[#D4AF37]"
                              aria-hidden="true"
                            />
                          )}
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>

                {/* Mobile Drawer Actions */}
                <div className="space-y-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    data-cursor="cta"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate(primaryActionPath);
                    }}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#E8E8F0] px-6 py-3 text-sm font-semibold text-[#05040A] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]"
                  >
                    <span>{primaryActionLabel}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {primaryActionPath !== '/exchange' && (
                    <button
                      type="button"
                      data-cursor="cta"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        navigate('/exchange');
                      }}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-white/10 px-6 py-2.5 text-xs font-medium text-[#E8E8F0] transition-colors hover:bg-white/20"
                    >
                      <span>Buy &amp; Sell Crypto</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}

                  <p className="pt-1 text-center text-xs text-[#777484]">
                    ProwlX · Crypto &amp; Gift Cards
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-4 py-3.5 sm:px-8 sm:py-4 lg:px-12">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 sm:gap-6">
          {/* Adaptive Brand Island: exposed/transparent at top, compact dark translucent surface on scroll */}
          <Link
            ref={brandRef}
            to="/"
            data-cursor="navigation"
            data-cursor-label="Home"
            onClick={() => handleNavSelection('/')}
            className={`pointer-events-auto relative inline-flex items-center whitespace-nowrap shrink-0 rounded-full px-3.5 py-2 -mx-3.5 -my-2 ring-1 transition-[background-color,box-shadow,border-color,backdrop-filter,opacity] duration-300 ease-out hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] ${
              scrolled
                ? 'bg-[#08070E]/92 backdrop-blur-md ring-white/10 shadow-[0_10px_28px_rgba(0,0,0,0.58)]'
                : 'bg-transparent backdrop-blur-none ring-transparent shadow-none'
            }`}
            aria-label="ProwlX Home"
          >
            <ProwlXLogo size={26} tone="violet" />
          </Link>

          {/* Minimal Floating Navigation Capsule (Desktop) */}
          <nav
            ref={navPillRef}
            aria-label="Primary navigation"
            className="pointer-events-auto hidden items-center gap-7 rounded-full bg-[#09080E]/86 px-7 py-2.5 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  data-cursor="navigation"
                  onPointerEnter={() => preloadRouteForPath(item.path)}
                  onFocus={() => preloadRouteForPath(item.path)}
                  onClick={() => handleNavSelection(item.path)}
                  className={`group relative py-1 text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-[#A09CB0] hover:text-white'
                  }`}
                >
                  <span
                    className={`inline-block transition-transform duration-150 ${
                      active ? 'font-semibold' : 'group-hover:-translate-y-[1px]'
                    }`}
                  >
                    {item.label}
                  </span>
                  {active ? (
                    <motion.span
                      layoutId="nav-kinetic-indicator"
                      transition={{
                        duration: reducedMotion ? 0 : MOTION_TOKENS.duration.micro,
                        ease: MOTION_TOKENS.ease.predator,
                      }}
                      className="absolute -bottom-0.5 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#A855F7] to-[#D4AF37]"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-0.5 left-0 right-0 h-[1px] origin-left scale-x-0 bg-gradient-to-r from-[#A855F7]/70 to-[#D4AF37]/70 transition-transform duration-200 group-hover:scale-x-100"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Context Action & Mobile Trigger */}
          <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 shrink-0">
            <MagneticButton
              type="button"
              strength={0.14}
              maxDisplacement={4}
              cursorMode="cta"
              cursorLabel={stage === 'giftcards' ? 'Gift Cards' : 'Trade'}
              onMouseEnter={() => preloadRouteForPath(primaryActionPath)}
              onFocus={() => preloadRouteForPath(primaryActionPath)}
              onClick={() => {
                setMobileMenuOpen(false);
                navigate(primaryActionPath);
              }}
              className="group hidden sm:inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#E8E8F0] px-5 py-2.5 text-xs font-semibold text-[#05040A] transition-all duration-200 hover:scale-[1.03] hover:bg-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]"
            >
              <DirectionalText
                text={primaryActionLabel}
                direction={stage === 'giftcards' ? 'up' : 'down'}
              />
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </MagneticButton>

            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0B0A10]/92 ring-1 ring-white/10 text-[#E8E8F0] transition-colors hover:bg-[#151320] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {mobileDrawer}
    </>
  );
};

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Leaf,
  Recycle,
  Zap,
  Mail,
} from 'lucide-react';
import { ROLE_LIST } from '../lib/roles.js';
import { useCurtainReveal } from '../context/CurtainRevealContext.jsx';
import { GlassSlideToConfirm } from '@/components/liquid-glass';
import { ContactUsSection } from '../components/welcome/ContactUsSection.jsx';

const HERO_SLIDES = [
  {
    id: 'overview',
    eyebrow: 'Intelligent campus operations',
    titleLead: 'Eco-Nexa',
    titleAccent: 'AI',
    tagline: 'Smart Campus. Sustainable Future.',
    description:
      'A unified command view of campus energy, water, and waste — helping every team make the next decision count.',
    icon: Leaf,
    metric: '4 Workspaces',
    metricLabel: 'Coordinated Control',
  },
  {
    id: 'electricity',
    eyebrow: 'Energy intelligence',
    titleLead: 'Electricity',
    titleAccent: 'Control',
    tagline: 'Room-Level Precision. Peak Alerting.',
    description:
      'Monitor classroom, lab, and department consumption with instant spike detection and live appliance awareness.',
    icon: Zap,
    metric: 'Real-Time',
    metricLabel: 'kWh Telemetry',
  },
  {
    id: 'water',
    eyebrow: 'Resource stewardship',
    titleLead: 'Water',
    titleAccent: 'Monitoring',
    tagline: 'Every Litre Tracked. Every Leak Flagged.',
    description:
      'Keep overhead tank levels visible, catch abnormal wastage early, and coordinate valve inspections faster.',
    icon: Droplets,
    metric: 'Live Tanks',
    metricLabel: 'Leakage Alerts',
  },
  {
    id: 'waste',
    eyebrow: 'Circular campus ops',
    titleLead: 'Smart Waste',
    titleAccent: 'Tracking',
    tagline: 'Segregated Streams. Cleaner Grounds.',
    description:
      'Track wet, dry, and recyclable smart bins across departments with overflow warnings and collection schedules.',
    icon: Recycle,
    metric: 'Smart Bins',
    metricLabel: 'Overflow Tracking',
  },
];

export function CampusIllustration() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1100 900" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="campus-sky" x1="550" y1="210" x2="550" y2="850" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D4AF37" stopOpacity=".09" />
          <stop offset=".55" stopColor="#D4AF37" stopOpacity=".025" />
          <stop offset="1" stopColor="#080A0A" stopOpacity=".7" />
        </linearGradient>
        <linearGradient id="campus-glass" x1="500" y1="240" x2="800" y2="680" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2DFA8" stopOpacity=".28" />
          <stop offset="1" stopColor="#D4AF37" stopOpacity=".035" />
        </linearGradient>
        <linearGradient id="campus-walk" x1="560" y1="600" x2="570" y2="900" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2DFA8" stopOpacity=".2" />
          <stop offset="1" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>
        <filter id="campus-glow" x="300" y="140" width="650" height="550" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="38" />
        </filter>
      </defs>
      <rect width="1100" height="900" fill="url(#campus-sky)" />
      <ellipse cx="620" cy="434" rx="235" ry="135" fill="#D4AF37" fillOpacity=".11" filter="url(#campus-glow)" />
      <path d="M0 610C179 577 312 590 465 608c177 22 375 25 635-31v323H0V610Z" fill="#0A0D0C" fillOpacity=".8" />
      <path d="m400 630 166-184 164 184 92 270H306l94-270Z" fill="#111615" stroke="#D4AF37" strokeOpacity=".28" />
      <path d="m397 631 169-188 167 188" stroke="#F2DFA8" strokeOpacity=".32" strokeWidth="2" />
      <path d="M467 609V488h199v121" fill="url(#campus-glass)" stroke="#D4AF37" strokeOpacity=".3" />
      <path d="M566 488v122m-99-61h199" stroke="#F2DFA8" strokeOpacity=".24" />
      <path d="M326 631h480v30H326z" fill="#D4AF37" fillOpacity=".07" />
      <path d="M352 670h428v155H352z" fill="#0B0F0E" stroke="#D4AF37" strokeOpacity=".23" />
      <path d="M374 692h52v77h-52zm82 0h52v77h-52zm82 0h52v77h-52zm82 0h52v77h-52zm82 0h52v77h-52z" fill="#F2DFA8" fillOpacity=".13" stroke="#D4AF37" strokeOpacity=".18" />
      <path d="M522 825v-77h88v77" fill="#D4AF37" fillOpacity=".08" stroke="#D4AF37" strokeOpacity=".26" />
      <path d="m352 551 67-24 40 20m173-41 78-27 99 27" stroke="#D4AF37" strokeOpacity=".2" strokeWidth="2" />
      <path d="m450 877 116-195 116 195" fill="url(#campus-walk)" />
      <g stroke="#D4AF37" strokeOpacity=".2">
        <path d="M205 835V653m0 42-34-24m34 53 34-28m654 139V623m0 44-31-20m31 57 33-24" strokeWidth="3" />
        <path d="M143 836v-90m0 22-24-17m24 39 27-17m705 63v-95m0 24-24-18m24 41 26-18" strokeWidth="2" />
      </g>
      <g fill="#F2DFA8">
        <circle cx="181" cy="294" r="1.8" fillOpacity=".6" /><circle cx="323" cy="192" r="1.4" fillOpacity=".8" />
        <circle cx="769" cy="243" r="1.6" fillOpacity=".55" /><circle cx="904" cy="384" r="1.4" fillOpacity=".75" />
        <circle cx="269" cy="465" r="1.2" fillOpacity=".55" /><circle cx="832" cy="123" r="1.8" fillOpacity=".7" />
        <circle cx="671" cy="340" r="1.1" fillOpacity=".7" /><circle cx="112" cy="398" r="1.2" fillOpacity=".5" />
      </g>
      <path d="M84 782c170-80 355-104 561-73 149 22 264 10 379-29" stroke="#D4AF37" strokeOpacity=".1" />
    </svg>
  );
}

const SLIDE_VARIANTS = {
  enter: (direction) => ({
    opacity: 0,
    x: direction >= 0 ? 64 : -64,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (direction) => ({
    opacity: 0,
    x: direction >= 0 ? -64 : 64,
  }),
};

const AUTOPLAY_INTERVAL_MS = 3000;
const SLIDE_DURATION_S = 0.65;

export function WelcomePage() {
  const navigate = useNavigate();
  const { enterWithCurtain } = useCurtainReveal();
  const reducedMotion = useReducedMotion();
  const [slideState, setSlideState] = useState({ index: 0, direction: 1 });
  const activeSlide = slideState.index;
  const direction = slideState.direction;

  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setSlideState((prev) => ({
        index: (prev.index + 1) % HERO_SLIDES.length,
        direction: 1,
      }));
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [reducedMotion, activeSlide]);

  const currentSlide = HERO_SLIDES[activeSlide];
  const SlideIcon = currentSlide.icon;

  function goToSlide(index, explicitDirection) {
    const nextIndex = (index + HERO_SLIDES.length) % HERO_SLIDES.length;
    setSlideState((prev) => {
      if (nextIndex === prev.index) return prev;
      const inferredDirection =
        explicitDirection !== undefined
          ? explicitDirection
          : nextIndex > prev.index
            ? 1
            : -1;
      return { index: nextIndex, direction: inferredDirection };
    });
  }

  function scrollToContact() {
    document.getElementById('contact-us')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <main className="relative isolate flex min-h-screen w-full flex-col justify-between overflow-x-clip bg-transparent px-5 py-6 sm:px-10 sm:py-8 lg:px-14">
      <div
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#07050c]/15 via-transparent to-[#07050c]/45"
        aria-hidden="true"
      />

      {/* Top Header */}
      <header
        className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 overflow-hidden rounded-2xl px-4 py-3 sm:px-5"
        style={{
          background:
            'linear-gradient(110deg, rgba(105, 82, 35, 0.22), rgba(190, 151, 65, 0.13), rgba(70, 53, 30, 0.20))',
          borderTop: '1px solid rgba(242, 223, 168, 0.10)',
          borderBottom: '1px solid rgba(218, 183, 105, 0.25)',
          borderLeft: '1px solid rgba(218, 183, 105, 0.12)',
          borderRight: '1px solid rgba(218, 183, 105, 0.12)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(242, 223, 168, 0.12)',
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(242, 223, 168, 0.38), rgba(212, 175, 55, 0.24), transparent)',
          }}
        />
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 shadow-[0_0_30px_rgba(212,175,55,.16)] sm:h-11 sm:w-11">
            <Leaf className="h-5 w-5 text-[#F2DFA8]" strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold tracking-[.22em] text-[#F2DFA8]">ECONEXA</span>
            <span className="text-[10px] uppercase tracking-[.25em] text-white/55">Campus intelligence</span>
          </span>
        </div>

        <div className="relative z-10 flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={scrollToContact}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-3.5 py-2 text-xs font-semibold text-[#F2DFA8] backdrop-blur-md transition-colors hover:border-[#F2DFA8]/70 hover:bg-[#D4AF37]/22 hover:text-[#FFF7DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 cursor-pointer"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Contact Us</span>
          </button>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-black/25 px-3.5 py-2 text-xs font-medium text-[#F2DFA8]/90 backdrop-blur-md transition-colors hover:border-[#D4AF37]/65 hover:text-[#FFF7DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Back to campus</span>
          </Link>
        </div>
      </header>

      {/* Center Prominent Carousel + "Please Welcome" Enter CTA */}
      <section
        aria-roledescription="carousel"
        aria-label="Eco-Nexa AI Highlights"
        className="relative z-10 mx-auto flex min-h-[calc(100vh-140px)] w-full max-w-4xl flex-1 flex-col items-center justify-center py-10 text-center sm:py-12"
      >
        <div className="relative flex min-h-[290px] w-full items-center justify-center overflow-hidden sm:min-h-[325px] lg:min-h-[345px]">
          <AnimatePresence initial={false} mode="sync" custom={direction}>
            <motion.div
              key={currentSlide.id}
              custom={direction}
              variants={reducedMotion ? undefined : SLIDE_VARIANTS}
              initial={reducedMotion ? { opacity: 1 } : 'enter'}
              animate={reducedMotion ? { opacity: 1 } : 'center'}
              exit={reducedMotion ? { opacity: 1 } : 'exit'}
              transition={{ duration: reducedMotion ? 0 : SLIDE_DURATION_S, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-center px-2 will-change-transform"
              aria-live="polite"
            >
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-black/35 px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[.22em] text-[#F2DFA8]/90 backdrop-blur-md">
                <SlideIcon className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                {currentSlide.eyebrow}
              </span>

              <h1 className="text-4xl font-semibold tracking-[-.04em] text-white sm:text-6xl lg:text-7xl">
                {currentSlide.titleLead}{' '}
                <span className="font-light text-[#D4AF37]">{currentSlide.titleAccent}</span>
              </h1>

              <p className="mt-4 text-base font-light tracking-wide text-[#F2DFA8] sm:text-2xl">
                {currentSlide.tagline}
              </p>

              <p className="mt-4 max-w-xl text-sm leading-6 text-white/70 sm:text-base sm:leading-7">
                {currentSlide.description}
              </p>

              <div className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-[#D4AF37]/25 bg-black/35 px-4 py-1.5 backdrop-blur-md">
                <span className="text-xs font-semibold tracking-wider text-[#F2DFA8]">{currentSlide.metric}</span>
                <span className="h-3 w-px bg-[#D4AF37]/35" aria-hidden="true" />
                <span className="text-[11px] text-white/60">{currentSlide.metricLabel}</span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Carousel Controls */}
        <div className="mt-6 flex items-center justify-center gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => goToSlide(activeSlide - 1, -1)}
            aria-label="Previous slide"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-black/35 text-[#F2DFA8]/85 backdrop-blur-md transition-colors hover:border-[#F2DFA8]/75 hover:bg-[#D4AF37]/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2" role="tablist" aria-label="Choose slide">
            {HERO_SLIDES.map((slide, idx) => {
              const isCurrent = idx === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Go to slide ${idx + 1}: ${slide.titleLead} ${slide.titleAccent}`}
                  onClick={() => goToSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/70 ${
                    isCurrent
                      ? 'w-8 bg-gradient-to-r from-[#D4AF37] to-[#F2DFA8] shadow-[0_0_12px_rgba(212,175,55,0.65)]'
                      : 'w-2 bg-white/30 hover:bg-[#D4AF37]/65'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => goToSlide(activeSlide + 1, 1)}
            aria-label="Next slide"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-black/35 text-[#F2DFA8]/85 backdrop-blur-md transition-colors hover:border-[#F2DFA8]/75 hover:bg-[#D4AF37]/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Welcome-to-login transition; credentials and role checks stay on LoginPage. */}
        <div className="mt-9 w-full max-w-sm sm:mt-10">
          <GlassSlideToConfirm
            label="Continue to admin sign-in"
            displayLabel="✨ PLEASE WELCOME ✨"
            onConfirm={() => enterWithCurtain(
              () => navigate('/login'),
              { label: 'Admin Access', subtitle: 'Choose your campus workspace' }
            )}
            className="w-full"
          />
        </div>
      </section>

      {/* Official Contact Us Section */}
      <ContactUsSection />

      {/* Subtle Bottom Footer */}
      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {ROLE_LIST.map((role) => {
              const Icon = role.icon;
              return (
                <span
                  key={role.id}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#111414]/90 text-[#F2DFA8]"
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              );
            })}
          </div>
          <p className="text-[11px] leading-4 text-white/50">
            One coordinated system · Four dedicated admin workspaces
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={scrollToContact}
            className="text-[11px] font-semibold tracking-[0.08em] text-[#F2DFA8]/85 transition-colors hover:text-[#FFF7DE] hover:underline underline-offset-4 cursor-pointer"
          >
            Contact Us
          </button>
          <span className="h-3 w-px bg-white/15" aria-hidden="true" />
          <p className="text-[11px] tracking-[.14em] text-white/45">
            Building a Greener Tomorrow.
          </p>
        </div>
      </footer>
    </main>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Leaf,
  Recycle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ROLE_LIST } from '../lib/roles.js';

const HERO_SLIDES = [
  {
    id: 'overview',
    eyebrow: 'Intelligent campus operations',
    titleLead: 'EcoCampus',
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

export function WelcomePage() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  useEffect(() => {
    if (carouselPaused || reducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [carouselPaused, reducedMotion]);

  const currentSlide = HERO_SLIDES[activeSlide];
  const SlideIcon = currentSlide.icon;

  function goToSlide(index) {
    setActiveSlide((index + HERO_SLIDES.length) % HERO_SLIDES.length);
  }

  return (
    <main className="login-luxury relative isolate flex min-h-screen w-full flex-col justify-between overflow-x-clip px-5 py-6 sm:px-10 sm:py-8 lg:px-14">
      <div className="login-campus-art" aria-hidden="true" />
      <CampusIllustration />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#080A0A]/55 via-[#080A0A]/20 to-[#080A0A]/92"
        aria-hidden="true"
      />

      {/* Top Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 shadow-[0_0_30px_rgba(212,175,55,.16)] sm:h-11 sm:w-11">
            <Leaf className="h-5 w-5 text-[#F2DFA8]" strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold tracking-[.22em] text-[#F2DFA8]">ECONEXA</span>
            <span className="text-[10px] uppercase tracking-[.25em] text-white/55">Campus intelligence</span>
          </span>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/25 bg-black/30 px-3.5 py-2 text-xs font-medium text-[#F2DFA8]/85 backdrop-blur-md transition-colors hover:border-[#D4AF37]/60 hover:text-[#FFF7DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to campus</span>
        </Link>
      </header>

      {/* Center Prominent Carousel + "Please Welcome" Enter CTA */}
      <section
        aria-roledescription="carousel"
        aria-label="EcoCampus AI Highlights"
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
        onFocusCapture={() => setCarouselPaused(true)}
        onBlurCapture={() => setCarouselPaused(false)}
        className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-10 text-center sm:py-12"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -12 }}
            transition={{ duration: reducedMotion ? 0 : 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center"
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

        {/* Carousel Controls */}
        <div className="mt-8 flex items-center justify-center gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => goToSlide(activeSlide - 1)}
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
                  className={`h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/70 ${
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
            onClick={() => goToSlide(activeSlide + 1)}
            aria-label="Next slide"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-black/35 text-[#F2DFA8]/85 backdrop-blur-md transition-colors hover:border-[#F2DFA8]/75 hover:bg-[#D4AF37]/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Directly Below Slider: Premium "Please Welcome" Enter Button -> /login */}
        <div className="mt-10">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="login-enter-btn group inline-flex items-center justify-center gap-3 rounded-full px-10 py-4 sm:px-14 sm:py-4"
          >
            <Sparkles
              className="relative z-10 h-4 w-4 text-[#D4AF37] transition-transform duration-300 group-hover:rotate-12 group-hover:text-[#FFF7DE]"
              aria-hidden="true"
            />
            <span className="relative z-10 font-serif text-base font-medium tracking-[0.22em] sm:text-lg">
              Please Welcome
            </span>
            <ArrowRight
              className="relative z-10 h-4 w-4 text-[#D4AF37] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#FFF7DE]"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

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

        <p className="text-[11px] tracking-[.14em] text-white/45">
          Building a Greener Tomorrow.
        </p>
      </footer>
    </main>
  );
}

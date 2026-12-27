import { motion, useReducedMotion } from 'framer-motion';
import { Building2, Mail, ArrowUpRight, Sparkles } from 'lucide-react';

const DEVELOPERS = [
  {
    id: 'piyush-raj',
    name: 'Piyush Raj',
    initials: 'PR',
    role: 'Developer',
    email: 'piyushk9153@gmail.com',
    github: 'https://github.com/Raj-piyush-18',
    githubHandle: 'Raj-piyush-18',
    linkedin: 'https://www.linkedin.com/in/piyush-kumar-7280a5387/',
  },
  {
    id: 'sanskar-thakur',
    name: 'Sanskar Thakur',
    initials: 'ST',
    role: 'Developer',
    email: 'thakursanskar7089@gmail.com',
    github: 'https://github.com/Sanskar-builds',
    githubHandle: 'Sanskar-builds',
    linkedin: 'https://www.linkedin.com/in/sanskar-thakur-b5a08b390',
  },
];

function GitHubIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function LinkedInIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065Zm1.782 13.019H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
    </svg>
  );
}

export function ContactUsSection() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="contact-us"
      aria-labelledby="contact-us-heading"
      className="relative z-10 mx-auto w-full max-w-6xl scroll-mt-10 py-16 sm:py-20"
    >
      {/* Subtle deep purple ambient lighting backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 h-72 w-full max-w-3xl rounded-full blur-3xl opacity-30"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(124, 58, 237, 0.42), rgba(212, 175, 55, 0.14) 52%, transparent 74%)',
        }}
      />

      {/* Section Header */}
      <motion.div
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reducedMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 mx-auto max-w-2xl text-center space-y-3"
      >
        <div className="flex items-center justify-center gap-3">
          <span
            aria-hidden="true"
            className="h-px w-10 sm:w-16"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(212, 175, 55, 0.65))' }}
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#1B1228]/70 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#F2DFA8] backdrop-blur-md">
            <Sparkles className="w-3 h-3 text-[#D4AF37]" aria-hidden="true" />
            Eco-Nexa-AI
          </span>
          <span
            aria-hidden="true"
            className="h-px w-10 sm:w-16"
            style={{ background: 'linear-gradient(270deg, transparent, rgba(212, 175, 55, 0.65))' }}
          />
        </div>

        <h2
          id="contact-us-heading"
          className="text-3xl sm:text-4xl font-extrabold tracking-[0.14em] uppercase"
          style={{
            backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #F2DFA8 55%, #D4AF37 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          CONTACT US
        </h2>

        <p className="text-base sm:text-lg font-medium text-[#E9DFF5] tracking-wide">
          Meet Our Developers
        </p>

        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C4B5FD]/85">
          <Building2 className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
          SIRT Bhopal
        </p>
      </motion.div>

      {/* Two Separate 3D Glassmorphism Developer Cards */}
      <div
        className="relative z-10 mt-10 grid grid-cols-1 md:grid-cols-2 gap-6"
        style={{ perspective: '1100px' }}
      >
        {DEVELOPERS.map((dev, idx) => (
          <motion.article
            key={dev.id}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={reducedMotion ? undefined : { y: -7, scale: 1.012, rotateX: 1.5 }}
            transition={{
              duration: reducedMotion ? 0 : 0.5,
              delay: reducedMotion ? 0 : idx * 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              transformStyle: 'preserve-3d',
              background:
                'linear-gradient(150deg, rgba(42, 22, 68, 0.54) 0%, rgba(16, 13, 24, 0.86) 52%, rgba(11, 10, 14, 0.94) 100%)',
              borderColor: 'rgba(218, 183, 105, 0.34)',
              boxShadow:
                '0 20px 48px rgba(0, 0, 0, 0.52), 0 0 28px rgba(124, 58, 237, 0.14), inset 0 1px 0 rgba(242, 223, 168, 0.2)',
            }}
            className="group relative overflow-hidden rounded-3xl border p-6 sm:p-7 backdrop-blur-2xl transition-[border-color,box-shadow] duration-300 hover:border-[#F2DFA8]/65 hover:shadow-[0_26px_58px_rgba(0,0,0,0.62),0_0_34px_rgba(212,175,55,0.20),0_0_26px_rgba(139,92,246,0.22)]"
          >
            {/* Metallic champagne-gold top hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px"
              style={{
                background:
                  'linear-gradient(90deg, transparent, rgba(242, 223, 168, 0.55), rgba(196, 181, 253, 0.3), transparent)',
              }}
            />

            {/* Soft purple corner glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full blur-3xl opacity-30 transition-opacity duration-300 group-hover:opacity-50"
              style={{ background: 'rgba(139, 92, 246, 0.55)' }}
            />

            {/* Developer Identity */}
            <div className="relative z-10 flex items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border text-lg font-extrabold tracking-wider text-[#F2DFA8]"
                style={{
                  borderColor: 'rgba(218, 183, 105, 0.5)',
                  background:
                    'linear-gradient(135deg, rgba(212, 175, 55, 0.24), rgba(109, 40, 217, 0.28))',
                  boxShadow:
                    '0 0 24px rgba(212, 175, 55, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                }}
              >
                {dev.initials}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-xl font-bold tracking-tight text-white truncate">
                  {dev.name}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#F2DFA8]">
                    {dev.role}
                  </span>
                  <span className="text-[11px] text-[#C4B5FD]/80">SIRT Bhopal</span>
                </div>
              </div>
            </div>

            {/* Email Link (clickable mailto) */}
            <a
              href={`mailto:${dev.email}`}
              aria-label={`Email ${dev.name} at ${dev.email}`}
              className="relative z-10 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-xs sm:text-[13px] text-[#F4F2F8] transition-all duration-200 hover:border-[#D4AF37]/50 hover:bg-[#D4AF37]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/12 text-[#F2DFA8]">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="truncate font-medium">{dev.email}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#D4AF37]/80" aria-hidden="true" />
            </a>

            {/* Official Social Links: GitHub & LinkedIn */}
            <div className="relative z-10 mt-4 grid grid-cols-2 gap-3">
              <a
                href={dev.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${dev.name} on GitHub (${dev.githubHandle})`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/14 bg-white/[0.05] px-3.5 py-2.5 text-xs font-semibold text-white transition-all duration-200 hover:border-[#D4AF37]/55 hover:bg-[#D4AF37]/14 hover:text-[#FFF7DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
              >
                <GitHubIcon className="h-4 w-4 shrink-0" />
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-65 shrink-0" aria-hidden="true" />
              </a>

              <a
                href={dev.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${dev.name} on LinkedIn`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#A78BFA]/30 bg-[#7C3AED]/15 px-3.5 py-2.5 text-xs font-semibold text-[#EDE9FE] transition-all duration-200 hover:border-[#C4B5FD]/70 hover:bg-[#7C3AED]/28 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4B5FD]/60"
              >
                <LinkedInIcon className="h-4 w-4 shrink-0" />
                <span>LinkedIn</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-65 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

export default ContactUsSection;

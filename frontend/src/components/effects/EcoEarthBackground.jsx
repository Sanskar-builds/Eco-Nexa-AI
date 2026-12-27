import { useEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext.jsx';
import './eco-earth-background.css';

const LEAF_CONFIGS = [
  { left: '6%', top: '82%', size: 22, duration: 22, delay: -4, color: '#34F5A4' },
  { left: '14%', top: '66%', size: 17, duration: 26, delay: -14, color: '#20D6A0' },
  { left: '22%', top: '88%', size: 25, duration: 24, delay: -9, color: '#34F5A4' },
  { left: '34%', top: '76%', size: 16, duration: 28, delay: -18, color: '#4ADE80' },
  { left: '46%', top: '92%', size: 20, duration: 25, delay: -7, color: '#20D6A0' },
  { left: '60%', top: '80%', size: 24, duration: 23, delay: -12, color: '#34F5A4' },
  { left: '72%', top: '88%', size: 18, duration: 27, delay: -2, color: '#4ADE80' },
  { left: '84%', top: '72%', size: 26, duration: 21, delay: -16, color: '#34F5A4' },
  { left: '92%', top: '86%', size: 19, duration: 29, delay: -11, color: '#20D6A0' },
  { left: '78%', top: '52%', size: 15, duration: 24, delay: -6, color: '#4ADE80' },
  { left: '28%', top: '50%', size: 14, duration: 26, delay: -20, color: '#20D6A0' },
  { left: '52%', top: '46%', size: 15, duration: 30, delay: -15, color: '#34F5A4' },
];

// Deterministic golden continental lattice dots on the rotating Earth SVG
const EARTH_CONTINENT_DOTS = Array.from({ length: 84 }, (_, i) => {
  const angle = (i * 137.508) * (Math.PI / 180);
  const r = Math.sqrt((i + 0.5) / 84) * 188;
  const cx = 200 + Math.cos(angle) * r;
  const cy = 200 + Math.sin(angle) * r;
  // Cluster into stylized organic continents
  const band = Math.sin(cx * 0.032) + Math.cos(cy * 0.036);
  const visible = band > -0.15;
  return {
    cx: Number(cx.toFixed(1)),
    cy: Number(cy.toFixed(1)),
    r: band > 0.7 ? 2.6 : 1.7,
    visible,
    gold: i % 3 !== 0,
  };
}).filter((d) => d.visible);

function FloatingLeaf({ style, color }) {
  return (
    <svg
      className="eco-earth-leaf"
      style={style}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M27 5C16 5 7 12 6 24c0 1.2.8 2 2 2 12-1 19-10 19-21Z"
        fill={color}
        fillOpacity="0.28"
        stroke={color}
        strokeWidth="1.2"
        strokeOpacity="0.65"
      />
      <path
        d="M7 25C12 19 18 13 25 7"
        stroke="#F2DFA8"
        strokeWidth="0.85"
        strokeOpacity="0.55"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Full-screen continuous Eco-Tech Animated Background mounted ONCE in App.jsx:
 * - Slowly rotating glowing Golden Earth with orbital energy rings & meridian lattice.
 * - Smooth neon-green & metallic-gold flowing energy waves (HTML5 canvas).
 * - Floating glowing green leaves drifting organically upward.
 * - Moving golden luminous particles with gentle twinkle.
 * - Dark readability scrim protecting all text, forms, tables & charts across every route.
 */
export function EcoEarthBackground() {
  const { theme } = useTheme();
  const mode = theme === 'pulse' ? 'pulse' : 'noir';
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef(null);
  const modeRef = useRef(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const leaves = useMemo(() => LEAF_CONFIGS, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let rafId = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles = [];
    let isHidden = document.hidden;

    const initScene = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = width < 768 ? 32 : 68;
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.24,
        vy: -0.08 - Math.random() * 0.28,
        r: 1.0 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        isGreen: i % 4 === 0,
      }));
    };

    const drawEnergyWave = (time, yRatio, amp, freq, speed, color, widthPx, blurAlpha) => {
      const baseY = height * yRatio;
      const step = Math.max(20, Math.round(width / 44));

      const tracePath = () => {
        ctx.beginPath();
        for (let x = -step; x <= width + step; x += step) {
          const y =
            baseY +
            Math.sin(x * freq + time * speed) * amp +
            Math.cos(x * freq * 0.52 - time * speed * 0.65) * (amp * 0.42);
          if (x === -step) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      };

      // Outer soft glow ribbon
      tracePath();
      ctx.strokeStyle = color.replace('ALPHA', blurAlpha.toFixed(3));
      ctx.lineWidth = widthPx * 5.2;
      ctx.stroke();

      // Crisp bright core stream
      tracePath();
      ctx.strokeStyle = color.replace('ALPHA', Math.min(0.65, blurAlpha * 3.1).toFixed(3));
      ctx.lineWidth = widthPx;
      ctx.stroke();
    };

    const renderFrame = (timestamp) => {
      const time = timestamp * 0.001;
      const isPulse = modeRef.current === 'pulse';
      ctx.clearRect(0, 0, width, height);

      // Neon green & golden flowing sustainability energy waves
      drawEnergyWave(time, 0.42, 46, 0.0029, 0.42, 'rgba(52, 245, 164, ALPHA)', 1.6, 0.06);
      drawEnergyWave(time + 1.4, 0.56, 38, 0.0025, -0.34, 'rgba(212, 175, 55, ALPHA)', 1.5, 0.075);
      drawEnergyWave(time + 3.1, 0.72, 52, 0.0021, 0.28, isPulse ? 'rgba(0, 229, 255, ALPHA)' : 'rgba(242, 223, 168, ALPHA)', 1.2, 0.055);
      drawEnergyWave(time + 4.7, 0.28, 30, 0.0031, -0.26, isPulse ? 'rgba(32, 214, 160, ALPHA)' : 'rgba(32, 214, 160, ALPHA)', 1.0, 0.045);

      // Moving golden & emerald luminous particles
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!reducedMotion) {
          p.x += p.vx + Math.sin(time * 0.5 + p.phase) * 0.14;
          p.y += p.vy;
          if (p.y < -20) {
            p.y = height + 20;
            p.x = Math.random() * width;
          }
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
        }

        const twinkle = 0.55 + 0.45 * Math.sin(time * 1.4 + p.phase);
        const rgb = p.isGreen
          ? isPulse
            ? '0, 229, 255'
            : '52, 245, 164'
          : '242, 223, 168';

        const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.5);
        halo.addColorStop(0, `rgba(${rgb}, ${(0.34 * twinkle).toFixed(3)})`);
        halo.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${rgb}, ${(0.78 * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (ts) => {
      if (!isHidden) renderFrame(ts);
      rafId = window.requestAnimationFrame(tick);
    };

    const onResize = () => {
      initScene();
      if (reducedMotion) renderFrame(0);
    };
    const onVisibility = () => {
      isHidden = document.hidden;
    };

    initScene();
    if (reducedMotion) {
      renderFrame(0);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion]);

  return (
    <div
      className={`eco-earth-bg ${mode}`}
      aria-hidden="true"
      data-eco-earth-bg={mode}
    >
      {/* Atmospheric Golden-Emerald Glow */}
      <div className="eco-earth-aura" />

      {/* Slowly Rotating Glowing Golden Earth + Energy Orbits */}
      <div className="eco-earth-globe-wrap">
        <div className="eco-earth-orbit eco-earth-orbit--outer" />
        <div className="eco-earth-orbit eco-earth-orbit--inner" />
        <div className="eco-earth-globe">
          <svg
            className="eco-earth-meridians"
            viewBox="0 0 400 400"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="200" cy="200" r="196" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1.2" />
            <ellipse cx="200" cy="200" rx="196" ry="54" stroke="#D4AF37" strokeOpacity="0.22" strokeWidth="0.9" />
            <ellipse cx="200" cy="200" rx="196" ry="118" stroke="#34F5A4" strokeOpacity="0.18" strokeWidth="0.9" />
            <ellipse cx="200" cy="200" rx="120" ry="196" stroke="#D4AF37" strokeOpacity="0.24" strokeWidth="0.9" />
            <ellipse cx="200" cy="200" rx="58" ry="196" stroke="#F2DFA8" strokeOpacity="0.2" strokeWidth="0.8" />
            <line x1="4" y1="200" x2="396" y2="200" stroke="#34F5A4" strokeOpacity="0.22" strokeWidth="0.8" />
            <line x1="200" y1="4" x2="200" y2="396" stroke="#D4AF37" strokeOpacity="0.22" strokeWidth="0.8" />
            {EARTH_CONTINENT_DOTS.map((d, idx) => (
              <circle
                key={idx}
                cx={d.cx}
                cy={d.cy}
                r={d.r}
                fill={d.gold ? '#F2DFA8' : '#34F5A4'}
                fillOpacity={d.gold ? 0.62 : 0.54}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Flowing Neon Green & Gold Energy Waves + Moving Golden Particles */}
      <canvas ref={canvasRef} className="eco-earth-canvas" />

      {/* Floating Green Leaves */}
      {leaves.map((leaf, idx) => (
        <FloatingLeaf
          key={idx}
          color={leaf.color}
          style={{
            left: leaf.left,
            top: leaf.top,
            width: leaf.size,
            height: leaf.size,
            animationDuration: `${leaf.duration}s`,
            animationDelay: `${leaf.delay}s`,
          }}
        />
      ))}

      {/* Dark Atmospheric Scrim for Crisp Text Readability */}
      <div className="eco-earth-scrim" />
    </div>
  );
}

export default EcoEarthBackground;

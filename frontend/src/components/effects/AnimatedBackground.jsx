import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext.jsx';
import './animated-background.css';

const PALETTES = {
  noir: {
    nodeCore: [242, 223, 168], // Champagne highlight
    nodeWarm: [212, 175, 55],  // Metallic gold
    line: [212, 175, 55],
    waveA: 'rgba(212, 175, 55, 0.085)',
    waveB: 'rgba(242, 223, 168, 0.055)',
    glowOpacity: 0.22,
  },
  pulse: {
    nodeCore: [158, 244, 255], // Luminous blue-cyan
    nodeWarm: [0, 229, 255],   // Electric cyan
    line: [0, 184, 212],
    waveA: 'rgba(0, 229, 255, 0.09)',
    waveB: 'rgba(0, 184, 212, 0.055)',
    glowOpacity: 0.24,
  },
};

function createNodes(width, height, count) {
  return Array.from({ length: count }, (_, idx) => {
    const depth = 0.45 + Math.random() * 0.85; // parallax layer factor
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22 * depth,
      vy: (Math.random() - 0.5) * 0.16 * depth,
      radius: 1.0 + Math.random() * 1.45 * depth,
      phase: Math.random() * Math.PI * 2,
      sway: 0.12 + Math.random() * 0.2,
      depth,
      warm: idx % 3 !== 0,
    };
  });
}

/**
 * Reusable futuristic continuous animated background:
 * - CSS flowing mesh gradients + blurred ambient wave sweep (animated-background.css).
 * - Lightweight HTML5 canvas with smooth ambient light waves, drifting luminous
 *   particles, fine connected constellation lines, and subtle mouse parallax.
 * - Mounted once in Layout.jsx (excluded from /welcome & /login).
 * - Pauses on hidden tab and honors prefers-reduced-motion.
 */
export function AnimatedBackground() {
  const { theme } = useTheme();
  const mode = theme === 'pulse' ? 'pulse' : 'noir';
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef(null);
  const modeRef = useRef(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let rafId = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes = [];
    let isHidden = document.hidden;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const setup = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 768;
      const targetCount = isMobile ? 24 : Math.min(48, Math.max(32, Math.round(width / 34)));
      nodes = createNodes(width, height, targetCount);
    };

    const drawRibbonWave = (time, yRatio, amplitude, freq, speed, strokeColor, lineWidth) => {
      const baseY = height * yRatio;
      ctx.beginPath();
      const step = Math.max(24, Math.round(width / 36));
      for (let x = -step; x <= width + step; x += step) {
        const y =
          baseY +
          Math.sin(x * freq + time * speed) * amplitude +
          Math.cos(x * freq * 0.55 - time * speed * 0.7) * (amplitude * 0.45);
        if (x === -step) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };

    const drawFrame = (timestamp) => {
      const time = timestamp * 0.001;
      const palette = PALETTES[modeRef.current] || PALETTES.noir;
      const maxLinkDist = width < 768 ? 108 : 148;

      ctx.clearRect(0, 0, width, height);

      // Gentle smoothed pointer parallax
      pointer.x += (pointer.tx - pointer.x) * 0.03;
      pointer.y += (pointer.ty - pointer.y) * 0.03;

      // Flowing translucent light-wave ribbons
      drawRibbonWave(time, 0.34, 34, 0.0028, 0.24, palette.waveA, 1.35);
      drawRibbonWave(time + 2.2, 0.68, 42, 0.0022, -0.19, palette.waveB, 1.15);

      // Compute current positions with soft drift + parallax
      const pts = nodes.map((n) => {
        if (!reducedMotion) {
          n.x += n.vx + Math.sin(time * n.sway + n.phase) * 0.08;
          n.y += n.vy + Math.cos(time * n.sway * 0.8 + n.phase) * 0.06;
          if (n.x < -30) n.x = width + 30;
          if (n.x > width + 30) n.x = -30;
          if (n.y < -30) n.y = height + 30;
          if (n.y > height + 30) n.y = -30;
        }
        return {
          x: n.x + pointer.x * n.depth * 18,
          y: n.y + pointer.y * n.depth * 14,
          r: n.radius,
          warm: n.warm,
          twinkle: 0.65 + 0.35 * Math.sin(time * 0.9 + n.phase),
        };
      });

      // Fine constellation connecting lines
      const [lr, lg, lb] = palette.line;
      ctx.lineWidth = 0.7;
      for (let i = 0; i < pts.length; i += 1) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j += 1) {
          const b = pts[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxLinkDist * maxLinkDist) {
            const alpha = (1 - Math.sqrt(distSq) / maxLinkDist) * 0.14;
            ctx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Luminous floating particles with soft halo
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const [cr, cg, cb] = p.warm ? palette.nodeWarm : palette.nodeCore;
        const glowRadius = p.r * 3.8;
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius);
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(palette.glowOpacity * p.twinkle).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.52 * p.twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (timestamp) => {
      if (!isHidden) {
        drawFrame(timestamp);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const handleResize = () => {
      setup();
      if (reducedMotion) drawFrame(0);
    };

    const handlePointerMove = (e) => {
      if (reducedMotion) return;
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleVisibility = () => {
      isHidden = document.hidden;
    };

    setup();
    if (reducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [reducedMotion]);

  return (
    <div
      className={`animated-background ${mode}`}
      aria-hidden="true"
      data-animated-bg={mode}
    >
      <div className="animated-background__wave" />
      <canvas ref={canvasRef} className="animated-background__canvas" />
    </div>
  );
}

export default AnimatedBackground;

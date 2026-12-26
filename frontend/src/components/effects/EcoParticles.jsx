import { useEffect, useRef } from 'react';

/**
 * React Bits-style ambient interactive particle field (canvas).
 * Lightweight, respects prefers-reduced-motion, Forest/Light Green tuned.
 */
export function EcoParticles({ count = 34, color = 'rgba(149, 213, 178, 0.55)', className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    let rafId;
    const pointer = { x: -999, y: -999 };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = parent.clientWidth * dpr;
      canvas.height = parent.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const parent = canvas.parentElement;
    const width = () => parent?.clientWidth || 600;
    const height = () => parent?.clientHeight || 260;

    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width(),
      y: Math.random() * height(),
      r: 1.2 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -0.15 - Math.random() * 0.35,
      alpha: 0.25 + Math.random() * 0.55,
    }));

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -999;
      pointer.y = -999;
    };

    parent?.addEventListener('mousemove', onMove);
    parent?.addEventListener('mouseleave', onLeave);

    const draw = () => {
      const w = width();
      const h = height();
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        // Gentle anti-gravity drift
        p.x += p.vx;
        p.y += p.vy;

        // Subtle cursor repulsion
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 85 && dist > 0) {
          const force = (85 - dist) / 85;
          p.x += (dx / dist) * force * 1.4;
          p.y += (dy / dist) * force * 1.4;
        }

        if (p.y < -6) {
          p.y = h + 6;
          p.x = Math.random() * w;
        }
        if (p.x < -6) p.x = w + 6;
        if (p.x > w + 6) p.x = -6;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = color;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      parent?.removeEventListener('mousemove', onMove);
      parent?.removeEventListener('mouseleave', onLeave);
    };
  }, [count, color]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}

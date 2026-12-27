import { useEffect, useRef } from 'react';
import { cn } from '../../lib/utils.js';

function parseColorToRgb(input) {
  if (!input || typeof input !== 'string') return { r: 255, g: 255, b: 255 };
  const s = input.trim();
  if (s.startsWith('#')) {
    let hex = s.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (hex.length >= 6) {
      const n = parseInt(hex.slice(0, 6), 16);
      if (!Number.isNaN(n)) {
        return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
      }
    }
  }
  const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (m) {
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) };
  }
  return { r: 255, g: 255, b: 255 };
}

function seededRand(seed) {
  let x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * LightStreaks — Falling light streaks tunnel canvas effect with lens refraction,
 * bloom tips, intro warp deceleration, hold-to-warp boost, and light/dark mode.
 */
export function LightStreaks({
  colors = ['#ffffff'],
  backgroundColor = '#94a3b8',
  speed = 0.3,
  streakCount = 2,
  streakWidth = 0.8,
  streakLength = 1,
  density = 0.6,
  twinkle = 0.3,
  glow = 1,
  backgroundGlow = 0.1,
  headGlow = 0.6,
  depth = 0.5,
  bloom = 0.35,
  zoom = 3,
  opacity = 1,
  mouseInteraction = true,
  mouseStrength = 0.4,
  mouseRadius = 0.45,
  mouseDampening = 0.15,
  lens = 0.5,
  holdToWarp = true,
  intro = true,
  fade = 0,
  lightMode = false,
  mixBlendMode,
  paused = false,
  dpr = 'auto',
  className = '',
  style,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const propsRef = useRef({});
  propsRef.current = {
    colors,
    backgroundColor,
    speed,
    streakCount,
    streakWidth,
    streakLength,
    density,
    twinkle,
    glow,
    backgroundGlow,
    headGlow,
    depth,
    bloom,
    zoom,
    opacity,
    mouseInteraction,
    mouseStrength,
    mouseRadius,
    mouseDampening,
    lens,
    holdToWarp,
    intro,
    fade,
    lightMode,
    paused,
    dpr,
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || typeof window === 'undefined') return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

    let width = 0;
    let height = 0;
    let rafId = null;
    let lastTime = performance.now();
    let elapsed = 0;

    // Pointer & warp state (tracks over container/window so parent overlays remain clickable)
    const pointer = {
      targetX: 0.5,
      targetY: 0.35,
      x: 0.5,
      y: 0.35,
      active: false,
      holding: false,
      warpBoost: intro && !reducedMotion ? 1.0 : 0,
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const pDpr = propsRef.current.dpr;
      const resolvedDpr = Math.min(
        2,
        pDpr === 'auto' || !Number.isFinite(Number(pDpr))
          ? window.devicePixelRatio || 1
          : Math.max(1, Number(pDpr))
      );
      canvas.width = Math.floor(width * resolvedDpr);
      canvas.height = Math.floor(height * resolvedDpr);
      ctx.setTransform(resolvedDpr, 0, 0, resolvedDpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Build deterministic pool of streaks across up to 16 layers
    const buildStreaks = (layers, dens) => {
      const clampedLayers = Math.max(1, Math.min(16, Math.round(layers || 2)));
      const perLayer = Math.max(6, Math.round(10 + Math.max(0, Math.min(1.5, dens)) * 18));
      const list = [];
      let seed = 1;
      for (let l = 0; l < clampedLayers; l++) {
        const layerDepth = clampedLayers === 1 ? 0.85 : (l + 1) / clampedLayers; // 0=deep, 1=near
        for (let i = 0; i < perLayer; i++) {
          list.push({
            lane: seededRand(seed++), // 0..1 across horizontal span
            y: seededRand(seed++), // 0..1 vertical progress
            layer: layerDepth,
            speedMul: 0.65 + seededRand(seed++) * 0.75,
            lenMul: 0.6 + seededRand(seed++) * 0.9,
            widthMul: 0.65 + seededRand(seed++) * 0.8,
            colorIdx: Math.floor(seededRand(seed++) * 8),
            phase: seededRand(seed++) * Math.PI * 2,
            twinkleFreq: 1.5 + seededRand(seed++) * 4.5,
          });
        }
      }
      return list;
    };

    let cachedLayers = Math.max(1, Math.min(16, Math.round(propsRef.current.streakCount || 2)));
    let cachedDensity = propsRef.current.density;
    let streaks = buildStreaks(cachedLayers, cachedDensity);

    const onPointerMove = (e) => {
      if (!propsRef.current.mouseInteraction) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      pointer.active = inside;
      if (inside) {
        pointer.targetX = (e.clientX - rect.left) / rect.width;
        pointer.targetY = (e.clientY - rect.top) / rect.height;
      }
    };

    const onPointerDown = (e) => {
      if (!propsRef.current.holdToWarp) return;
      const rect = container.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (inside) pointer.holding = true;
    };

    const onPointerUp = () => {
      pointer.holding = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });

    const drawFrame = (dt) => {
      const p = propsRef.current;
      const clampedLayers = Math.max(1, Math.min(16, Math.round(p.streakCount || 2)));
      if (clampedLayers !== cachedLayers || p.density !== cachedDensity) {
        cachedLayers = clampedLayers;
        cachedDensity = p.density;
        streaks = buildStreaks(cachedLayers, cachedDensity);
      }

      const paletteRaw =
        Array.isArray(p.colors) && p.colors.length > 0 ? p.colors.slice(0, 8) : ['#ffffff'];
      const palette = paletteRaw.map(parseColorToRgb);
      const bgGlowRgb = parseColorToRgb(p.backgroundColor);

      // Smooth cursor dampening
      const damp = Math.max(0, Number(p.mouseDampening) || 0);
      if (damp === 0) {
        pointer.x = pointer.targetX;
        pointer.y = pointer.targetY;
      } else {
        const k = 1 - Math.exp(-dt / Math.max(0.015, damp));
        pointer.x += (pointer.targetX - pointer.x) * k;
        pointer.y += (pointer.targetY - pointer.y) * k;
      }

      // Intro warp arrival & hold-to-warp boost
      const targetBoost = p.holdToWarp && pointer.holding ? 1.0 : 0;
      const boostRate = pointer.holding ? 4.2 : 1.4;
      pointer.warpBoost += (targetBoost - pointer.warpBoost) * Math.min(1, dt * boostRate);

      // Clear canvas
      if (p.lightMode) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.clearRect(0, 0, width, height);
      }

      // Soft top radial background glow
      const bgGlowAmt = Math.max(0, Number(p.backgroundGlow) || 0);
      if (bgGlowAmt > 0) {
        const gx = width * 0.5 + (p.mouseInteraction && pointer.active ? (pointer.x - 0.5) * width * 0.12 : 0);
        const gr = Math.max(width, height) * 0.72;
        const grad = ctx.createRadialGradient(gx, -height * 0.12, 0, gx, -height * 0.12, gr);
        const alpha = Math.min(0.85, bgGlowAmt * (p.lightMode ? 0.55 : 0.95));
        grad.addColorStop(0, `rgba(${bgGlowRgb.r}, ${bgGlowRgb.g}, ${bgGlowRgb.b}, ${alpha})`);
        grad.addColorStop(0.55, `rgba(${bgGlowRgb.r}, ${bgGlowRgb.g}, ${bgGlowRgb.b}, ${alpha * 0.25})`);
        grad.addColorStop(1, `rgba(${bgGlowRgb.r}, ${bgGlowRgb.g}, ${bgGlowRgb.b}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      const speedVal = Math.max(0, Number(p.speed) || 0.3);
      const effectiveSpeed = speedVal * (1 + pointer.warpBoost * 3.8);
      const zoomFactor = Math.max(0.8, Math.min(8, Number(p.zoom) || 3)) / 3;
      const depthStrength = Math.max(0, Math.min(1, Number(p.depth) || 0.5));
      const twinkleAmt = Math.max(0, Math.min(1, Number(p.twinkle) || 0));
      const glowAmt = Math.max(0, Number(p.glow) || 0);
      const headGlowAmt = Math.max(0, Math.min(1, Number(p.headGlow) || 0));
      const bloomAmt = Math.max(0, Number(p.bloom) || 0);
      const lenBase = Math.max(0.15, Number(p.streakLength) || 1);
      const wBase = Math.max(0.2, Number(p.streakWidth) || 0.8);
      const mouseR = Math.max(0.05, Number(p.mouseRadius) || 0.45);
      const mouseStr = Math.max(0, Number(p.mouseStrength) || 0);
      const lensAmt = Math.max(0, Number(p.lens) || 0);

      // Additive blending for luminous streaks on dark backgrounds
      ctx.save();
      ctx.globalCompositeOperation = p.lightMode ? 'source-over' : 'lighter';

      const mxPx = pointer.x * width;
      const myPx = pointer.y * height;
      const mRadPx = mouseR * Math.max(width, height);
      const vanishX = width * 0.5;
      const vanishY = -height * 0.22 * (1 / Math.max(0.6, zoomFactor));

      for (let i = 0; i < streaks.length; i++) {
        const st = streaks[i];
        if (!p.paused && !reducedMotion) {
          const advance =
            dt * effectiveSpeed * (0.28 + st.layer * 0.95) * st.speedMul;
          st.y += advance;
          if (st.y > 1.35) {
            st.y -= 1.55;
            st.lane = (st.lane + 0.371) % 1;
          }
        }

        const c = palette[st.colorIdx % palette.length];
        // Depth dimming for far layers
        const depthAlpha = 1 - depthStrength * (1 - st.layer) * 0.82;

        // Perspective fan from top tunnel origin
        const normX = (st.lane - 0.5) * (1.28 + st.layer * 0.45) * zoomFactor;
        const tHead = Math.max(-0.15, Math.min(1.45, st.y));
        const spread = 0.22 + tHead * 0.95;

        let xHead = vanishX + normX * width * 0.5 * spread;
        let yHead = tHead * height;

        // Tail length grows with warp boost and depth
        const tailFrac =
          (0.11 + st.layer * 0.14) *
          lenBase *
          st.lenMul *
          (1 + pointer.warpBoost * 1.45);
        const tTail = tHead - tailFrac;
        const spreadTail = Math.max(0.08, 0.22 + tTail * 0.95);
        let xTail = vanishX + normX * width * 0.5 * spreadTail;
        let yTail = tTail * height;

        // Cursor lens bending & localized brightening
        let mouseBoost = 1;
        if (p.mouseInteraction && pointer.active && mRadPx > 1) {
          const dx = xHead - mxPx;
          const dy = yHead - myPx;
          const dist = Math.hypot(dx, dy);
          if (dist < mRadPx && dist > 0.001) {
            const falloff = 1 - dist / mRadPx;
            const smooth = falloff * falloff;
            mouseBoost = 1 + smooth * mouseStr * 1.8;
            if (lensAmt > 0) {
              const push = smooth * lensAmt * 38;
              xHead += (dx / dist) * push;
              yHead += (dy / dist) * push * 0.35;
              xTail += (dx / dist) * push * 0.32;
            }
          }
        }

        const twk =
          twinkleAmt > 0 && !reducedMotion
            ? 1 - twinkleAmt * (0.5 - 0.5 * Math.sin(elapsed * st.twinkleFreq + st.phase))
            : 1;

        const baseAlpha = Math.min(
          1,
          Math.max(0.02, 0.26 * depthAlpha * twk * glowAmt * mouseBoost * (0.55 + st.layer * 0.55))
        );

        const lw = Math.max(0.5, wBase * st.widthMul * (0.65 + st.layer * 1.15));

        const grad = ctx.createLinearGradient(xTail, yTail, xHead, yHead);
        grad.addColorStop(0, `rgba(${c.r}, ${c.g}, ${c.b}, 0)`);
        grad.addColorStop(0.7, `rgba(${c.r}, ${c.g}, ${c.b}, ${baseAlpha * 0.65})`);
        if (headGlowAmt > 0 && !p.lightMode) {
          const hr = Math.round(c.r + (255 - c.r) * headGlowAmt * 0.85);
          const hg = Math.round(c.g + (255 - c.g) * headGlowAmt * 0.85);
          const hb = Math.round(c.b + (255 - c.b) * headGlowAmt * 0.85);
          grad.addColorStop(1, `rgba(${hr}, ${hg}, ${hb}, ${Math.min(1, baseAlpha * (1 + headGlowAmt))})`);
        } else {
          grad.addColorStop(1, `rgba(${c.r}, ${c.g}, ${c.b}, ${baseAlpha})`);
        }

        ctx.beginPath();
        ctx.moveTo(xTail, yTail);
        ctx.lineTo(xHead, yHead);
        ctx.strokeStyle = grad;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Soft bloom around bright tips
        if (bloomAmt > 0 && yHead >= -20 && yHead <= height + 20) {
          const tipR = lw * (2.6 + bloomAmt * 5.2);
          const tipAlpha = Math.min(0.85, baseAlpha * bloomAmt * 0.85);
          const tipGrad = ctx.createRadialGradient(xHead, yHead, 0, xHead, yHead, tipR);
          const tr = p.lightMode ? c.r : Math.round(c.r + (255 - c.r) * headGlowAmt * 0.7);
          const tg = p.lightMode ? c.g : Math.round(c.g + (255 - c.g) * headGlowAmt * 0.7);
          const tb = p.lightMode ? c.b : Math.round(c.b + (255 - c.b) * headGlowAmt * 0.7);
          tipGrad.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, ${tipAlpha})`);
          tipGrad.addColorStop(1, `rgba(${tr}, ${tg}, ${tb}, 0)`);
          ctx.fillStyle = tipGrad;
          ctx.beginPath();
          ctx.arc(xHead, yHead, tipR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    // Draw initial frame immediately
    drawFrame(0.016);

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!propsRef.current.paused) elapsed += dt;
      drawFrame(dt);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  const clampedFade = Math.max(0, Math.min(1, Number(fade) || 0));
  const maskStyle =
    clampedFade > 0
      ? {
          WebkitMaskImage: `radial-gradient(ellipse at center, #000 ${Math.round((1 - clampedFade * 0.72) * 100)}%, transparent 100%)`,
          maskImage: `radial-gradient(ellipse at center, #000 ${Math.round((1 - clampedFade * 0.72) * 100)}%, transparent 100%)`,
        }
      : undefined;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden',
        className
      )}
      style={{
        opacity: Math.max(0, Math.min(1, Number(opacity) ?? 1)),
        mixBlendMode,
        ...maskStyle,
        ...style,
      }}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}

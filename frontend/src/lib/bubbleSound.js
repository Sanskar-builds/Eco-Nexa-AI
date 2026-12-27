import { useEffect, useState } from 'react';

const STORAGE_KEY = 'econexa_glass_sound_enabled';
const CHANGE_EVENT = 'econexa:glass-sound-change';

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctor();
  }
  return sharedAudioCtx;
}

export function isGlassSoundEnabled() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function setGlassSoundEnabled(enabled) {
  const next = Boolean(enabled);
  try {
    localStorage.setItem(STORAGE_KEY, String(next));
  } catch {
    // Ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: next }));
  }
}

/**
 * Plays a short, soft, crystalline glass click sound using the Web Audio API.
 * Only ever invoked after a genuine user interaction; never on page load.
 */
export function playGlassBubbleSound() {
  if (!isGlassSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(850, now);
    osc.frequency.exponentialRampToValueAtTime(1350, now + 0.06);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.025, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  } catch {
    // Sound is optional; respect autoplay/mute restrictions silently.
  }
}

/**
 * React hook subscribed to the global Glass Click Sound preference.
 */
export function useGlassSound() {
  const [soundEnabled, setEnabled] = useState(isGlassSoundEnabled);

  useEffect(() => {
    const handler = (event) => {
      if (typeof event?.detail === 'boolean') {
        setEnabled(event.detail);
      } else {
        setEnabled(isGlassSoundEnabled());
      }
    };
    window.addEventListener(CHANGE_EVENT, handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(CHANGE_EVENT, handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setGlassSoundEnabled(next);
    if (next) {
      // Gentle confirmation ping on turning sound ON
      setTimeout(() => playGlassBubbleSound(), 10);
    }
  };

  return { soundEnabled, setSoundEnabled: setGlassSoundEnabled, toggleSound };
}

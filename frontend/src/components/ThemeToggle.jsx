import { useState, useEffect } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Link } from 'react-router-dom';
import { Check, Palette, Sparkles, Moon, Volume2, VolumeX } from 'lucide-react';
import { THEME_OPTIONS, useTheme } from '../context/ThemeContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { useGlassSound } from '../lib/bubbleSound.js';
import { GlassIconButton } from './liquid-glass/GlassIconButton.jsx';

const ICONS = {
  pulse: Sparkles,
  noir: Moon,
};

export function ThemeToggle() {
  const { theme, applyTheme } = useTheme();
  const { pushToast } = useCampus();
  const { soundEnabled, toggleSound } = useGlassSound();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(theme);

  useEffect(() => {
    if (open) setDraft(theme);
  }, [open, theme]);

  const draftMeta = THEME_OPTIONS.find((opt) => opt.id === draft) || THEME_OPTIONS[0];
  const hasPendingChange = draft !== theme;

  const handleApply = () => {
    applyTheme(draft);
    pushToast('Theme Applied', 'Theme applied successfully!', 'success');
    setOpen(false);
  };

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <GlassIconButton
          aria-label={`Appearance theme: ${theme === 'pulse' ? 'Pulse Mode' : 'Noir Mode'}`}
          title="Appearance settings (Pulse Mode / Noir Mode)"
          size="sm"
          className="text-[var(--accent-text)]"
        >
          <Palette className="w-[17px] h-[17px]" aria-hidden="true" />
        </GlassIconButton>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="animate-dropdown-in z-50 w-72 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[0_18px_48px_rgba(0,0,0,0.62)] p-3 focus:outline-none space-y-3"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <p className="text-xs font-bold tracking-wide text-[var(--text-primary)]">
                Appearance
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">
                Select, preview &amp; apply
              </p>
            </div>
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className="text-[10.5px] font-semibold text-[var(--accent)] hover:underline"
            >
              Full Settings
            </Link>
          </div>

          {/* Theme Selector (Pulse Mode & Noir Mode only — no System Default) */}
          <div className="space-y-1.5" role="radiogroup" aria-label="Select theme">
            {THEME_OPTIONS.map((opt) => {
              const Icon = ICONS[opt.id] || Sparkles;
              const selected = draft === opt.id;
              const isCurrent = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setDraft(opt.id)}
                  className="w-full flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all"
                  style={{
                    borderColor: selected ? opt.swatches.accent : 'var(--border-subtle)',
                    backgroundColor: selected ? `${opt.swatches.accent}16` : 'var(--bg-surface-elevated)',
                  }}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border"
                      style={{
                        backgroundColor: opt.swatches.card,
                        borderColor: `${opt.swatches.accent}66`,
                        color: opt.swatches.accent,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold tracking-wide text-[var(--text-primary)] leading-tight">
                        {opt.name}
                      </span>
                      <span className="block text-[10px] text-[var(--text-muted)] truncate">
                        {isCurrent ? 'Currently active' : opt.subtitle}
                      </span>
                    </span>
                  </span>
                  {selected && (
                    <Check
                      className="w-4 h-4 shrink-0"
                      style={{ color: opt.swatches.accent }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Live Mini Preview */}
          <div
            className="rounded-xl border p-2.5 space-y-2 transition-colors"
            style={{
              backgroundColor: draftMeta.swatches.bg,
              borderColor: draftMeta.swatches.border,
            }}
            aria-label={`${draftMeta.name} preview`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: draftMeta.swatches.muted }}>
                Live Preview
              </span>
              <span
                className="text-[9.5px] font-bold"
                style={{ color: draftMeta.swatches.accent }}
              >
                {draftMeta.name}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[0.55, 0.9, 0.7].map((h, i) => (
                <div
                  key={i}
                  className="rounded-lg border p-1.5"
                  style={{
                    backgroundColor: draftMeta.swatches.card,
                    borderColor: draftMeta.swatches.border,
                  }}
                >
                  <div
                    className="h-1.5 rounded-full"
                    style={{
                      width: `${Math.round(h * 100)}%`,
                      backgroundColor: i === 1 ? draftMeta.swatches.accent : draftMeta.swatches.accent2,
                    }}
                  />
                  <div
                    className="mt-1.5 h-1 rounded-full w-2/3 opacity-40"
                    style={{ backgroundColor: draftMeta.swatches.text }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Glass Click Sound Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={soundEnabled}
            onClick={toggleSound}
            className="w-full flex items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] hover:border-[var(--accent)]/45 px-3 py-2 text-left transition-all cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
              )}
              <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                Glass Click Sound
              </span>
            </span>
            <span
              className="inline-flex items-center rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider shrink-0"
              style={{
                backgroundColor: soundEnabled ? 'var(--bg-accent-soft)' : 'rgba(255,255,255,0.08)',
                color: soundEnabled ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              {soundEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Apply Changes Button */}
          <button
            type="button"
            disabled={!hasPendingChange}
            onClick={handleApply}
            className="w-full rounded-xl py-2 px-3 text-xs font-bold tracking-wide transition-all disabled:opacity-45 disabled:cursor-not-allowed"
            style={{
              background: hasPendingChange
                ? `linear-gradient(135deg, ${draftMeta.swatches.accent}, ${draftMeta.swatches.accent2})`
                : 'var(--bg-surface-elevated)',
              color: hasPendingChange ? '#05090D' : 'var(--text-muted)',
              boxShadow: hasPendingChange ? `0 0 20px ${draftMeta.swatches.accent}45` : 'none',
            }}
          >
            Apply Changes
          </button>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { Calendar, ChevronDown, Clock, X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const ITEM_HEIGHT = 38;
const VISIBLE_ROWS = 5;
const REEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS;
const PAD_COUNT = Math.floor(VISIBLE_ROWS / 2);

const pad = (n) => String(n).padStart(2, '0');

export function toLocalDateString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toLocalMonthString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function toLocalDateTimeString(date) {
  return `${toLocalDateString(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getDocLang() {
  if (typeof document === 'undefined') return undefined;
  return document.documentElement.lang || undefined;
}

/**
 * Timezone-safe parser for 'YYYY-MM-DD', 'YYYY-MM', or 'YYYY-MM-DDTHH:mm'.
 * Never invokes UTC conversion so selected calendar days never shift.
 */
export function parseReelValue(value, mode = 'datetime') {
  const now = new Date();
  if (!value || typeof value !== 'string') {
    const fallback = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0, 0);
    return fallback;
  }

  const mDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (mDateOnly) {
    return new Date(Number(mDateOnly[1]), Number(mDateOnly[2]) - 1, Number(mDateOnly[3]), 9, 0, 0, 0);
  }

  const mMonthOnly = /^(\d{4})-(\d{2})$/.exec(value);
  if (mMonthOnly) {
    return new Date(Number(mMonthOnly[1]), Number(mMonthOnly[2]) - 1, 1, 9, 0, 0, 0);
  }

  const mDateTime = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (mDateTime) {
    return new Date(
      Number(mDateTime[1]),
      Number(mDateTime[2]) - 1,
      Number(mDateTime[3]),
      Number(mDateTime[4]),
      Number(mDateTime[5]),
      0,
      0
    );
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return mode === 'month'
      ? new Date(now.getFullYear(), now.getMonth(), 1, 9, 0, 0, 0)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0, 0);
  }
  return parsed;
}

export function formatReelValue(date, mode = 'datetime') {
  if (mode === 'date') return toLocalDateString(date);
  if (mode === 'month') return toLocalMonthString(date);
  return toLocalDateTimeString(date);
}

function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function clampDate(date, min, max, mode) {
  let d = new Date(date.getTime());
  if (min) {
    const minD = parseReelValue(min, mode);
    if (d < minD) d = new Date(minD.getTime());
  }
  if (max) {
    const maxD = parseReelValue(max, mode);
    if (mode === 'date') maxD.setHours(23, 59, 59, 999);
    if (d > maxD) d = new Date(maxD.getTime());
  }
  return d;
}

/**
 * Lightweight controller mirroring @ui-sdk/react/date-input's createDateInputController().
 * Allows preset buttons or parent effects to push values directly into GlassDateReel.
 */
export function createDateInputController() {
  let currentValue = null;
  const listeners = new Set();
  return {
    getValue: () => currentValue,
    setValue: (nextValue) => {
      currentValue = nextValue;
      listeners.forEach((fn) => fn(nextValue));
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

function ReelColumn({
  label,
  options,
  selectedValue,
  onSelect,
  widthClass = 'flex-1 min-w-[56px]',
  align = 'center',
}) {
  const scrollRef = useRef(null);
  const hasMountedRef = useRef(false);
  const dragging = useRef(false);
  const dragStartY = useRef(0);
  const dragStartScroll = useRef(0);
  const snapTimer = useRef(null);
  const reducedMotion = useReducedMotion();

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === selectedValue)
  );

  // Snap immediately on initial mount; smooth-scroll on external preset/value changes
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || dragging.current) return;
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (!hasMountedRef.current) {
      el.scrollTop = targetTop;
      hasMountedRef.current = true;
      return;
    }
    if (Math.abs(el.scrollTop - targetTop) > 1) {
      el.scrollTo({
        top: targetTop,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    }
  }, [selectedIndex, reducedMotion]);

  const commitScrollIndex = useCallback(
    (scrollTop) => {
      const idx = Math.max(0, Math.min(options.length - 1, Math.round(scrollTop / ITEM_HEIGHT)));
      const opt = options[idx];
      if (opt && opt.value !== selectedValue) {
        onSelect(opt.value);
      }
      const el = scrollRef.current;
      if (el) {
        el.scrollTo({
          top: idx * ITEM_HEIGHT,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
    },
    [options, selectedValue, onSelect, reducedMotion]
  );

  const handleScroll = (e) => {
    const top = e.currentTarget.scrollTop;
    window.clearTimeout(snapTimer.current);
    snapTimer.current = window.setTimeout(() => {
      if (!dragging.current) commitScrollIndex(top);
    }, 90);
  };

  useEffect(() => () => window.clearTimeout(snapTimer.current), []);

  const handlePointerDown = (e) => {
    if (e.pointerType === 'touch') return;
    const el = scrollRef.current;
    if (!el) return;
    dragging.current = true;
    dragStartY.current = e.clientY;
    dragStartScroll.current = el.scrollTop;
    el.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragging.current || !scrollRef.current) return;
    const delta = e.clientY - dragStartY.current;
    scrollRef.current.scrollTop = dragStartScroll.current - delta;
  };

  const handlePointerUp = () => {
    if (!dragging.current || !scrollRef.current) return;
    dragging.current = false;
    commitScrollIndex(scrollRef.current.scrollTop);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.min(options.length - 1, selectedIndex + 1);
      onSelect(options[next].value);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = Math.max(0, selectedIndex - 1);
      onSelect(options[prev].value);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSelect(options[0].value);
    } else if (e.key === 'End') {
      e.preventDefault();
      onSelect(options[options.length - 1].value);
    }
  };

  return (
    <div className={cn('relative flex flex-col items-stretch', widthClass)}>
      <span className="mb-1 text-center text-[9.5px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)] select-none">
        {label}
      </span>
      <div
        ref={scrollRef}
        role="listbox"
        tabIndex={0}
        aria-label={label}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        style={{ height: REEL_HEIGHT, scrollSnapType: 'y mandatory' }}
        className="relative overflow-y-auto overflow-x-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/60 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden cursor-grab active:cursor-grabbing select-none"
      >
        <div style={{ height: ITEM_HEIGHT * PAD_COUNT }} aria-hidden="true" />
        {options.map((opt, idx) => {
          const distance = Math.abs(idx - selectedIndex);
          const isSelected = idx === selectedIndex;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => onSelect(opt.value)}
              style={{
                height: ITEM_HEIGHT,
                scrollSnapAlign: 'center',
                opacity: isSelected ? 1 : distance === 1 ? 0.62 : 0.3,
                transform: reducedMotion
                  ? undefined
                  : `scale(${isSelected ? 1.05 : distance === 1 ? 0.94 : 0.86})`,
              }}
              className={cn(
                'w-full px-1.5 flex items-center text-sm tabular-nums transition-[opacity,transform,color] duration-150',
                align === 'left' ? 'justify-start pl-2.5' : 'justify-center',
                isSelected
                  ? 'font-extrabold text-[var(--text-primary)]'
                  : 'font-medium text-[var(--text-secondary)] hover:opacity-90'
              )}
            >
              {opt.display}
            </button>
          );
        })}
        <div style={{ height: ITEM_HEIGHT * PAD_COUNT }} aria-hidden="true" />
      </div>
    </div>
  );
}

/**
 * Interactive Liquid Glass Date & Time Reel.
 * Zero extra dependencies — pure React + Framer Motion matching the reference UX.
 */
export function GlassDateReel({
  controller,
  value,
  defaultValue,
  onValueChange,
  mode = 'datetime', // 'datetime' | 'date' | 'month'
  minuteStep = 5,
  min,
  max,
  minYear,
  maxYear,
  className,
  'aria-labelledby': ariaLabelledBy,
  'aria-label': ariaLabel,
}) {
  const isControlled = value !== undefined;
  const [internalVal, setInternalVal] = useState(() => {
    const initial = value ?? defaultValue;
    if (initial) return initial;
    return formatReelValue(parseReelValue(null, mode), mode);
  });

  const activeValue = isControlled ? value : internalVal;

  const commitValue = useCallback(
    (nextRaw) => {
      const clamped = clampDate(parseReelValue(nextRaw, mode), min, max, mode);
      const formatted = formatReelValue(clamped, mode);
      if (!isControlled) setInternalVal(formatted);
      controller?.setValue?.(formatted);
      onValueChange?.(formatted);
    },
    [mode, min, max, isControlled, controller, onValueChange]
  );

  // Listen to external controller.setValue(...) calls from preset buttons
  useEffect(() => {
    if (!controller?.subscribe) return undefined;
    return controller.subscribe((next) => {
      if (!next) return;
      const clamped = clampDate(parseReelValue(next, mode), min, max, mode);
      const formatted = formatReelValue(clamped, mode);
      if (!isControlled) setInternalVal(formatted);
      onValueChange?.(formatted);
    });
  }, [controller, mode, min, max, isControlled, onValueChange]);

  const dateObj = useMemo(() => parseReelValue(activeValue, mode), [activeValue, mode]);
  const lang = getDocLang();

  const currentYear = new Date().getFullYear();
  const startYear = minYear ?? (min ? parseReelValue(min, mode).getFullYear() : currentYear - 2);
  const endYear = maxYear ?? (max ? parseReelValue(max, mode).getFullYear() : currentYear + 3);

  const monthOptions = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(lang, { month: 'short' });
    return Array.from({ length: 12 }, (_, m) => ({
      value: m,
      display: fmt.format(new Date(2026, m, 1)),
    }));
  }, [lang]);

  const yearOptions = useMemo(
    () =>
      Array.from({ length: Math.max(1, endYear - startYear + 1) }, (_, i) => {
        const y = startYear + i;
        return { value: y, display: String(y) };
      }),
    [startYear, endYear]
  );

  const dayOptions = useMemo(() => {
    const maxD = daysInMonth(dateObj.getFullYear(), dateObj.getMonth());
    return Array.from({ length: maxD }, (_, i) => ({
      value: i + 1,
      display: pad(i + 1),
    }));
  }, [dateObj]);

  const hourOptions = useMemo(
    () =>
      Array.from({ length: 24 }, (_, h) => ({
        value: h,
        display: pad(h),
      })),
    []
  );

  const minuteOptions = useMemo(() => {
    const step = Math.max(1, Number(minuteStep) || 5);
    const list = [];
    for (let m = 0; m < 60; m += step) {
      list.push({ value: m, display: pad(m) });
    }
    return list;
  }, [minuteStep]);

  const updatePart = (part, nextNum) => {
    let y = dateObj.getFullYear();
    let m = dateObj.getMonth();
    let d = dateObj.getDate();
    let h = dateObj.getHours();
    let minVal = dateObj.getMinutes();

    if (part === 'year') y = nextNum;
    if (part === 'month') m = nextNum;
    if (part === 'day') d = nextNum;
    if (part === 'hour') h = nextNum;
    if (part === 'minute') minVal = nextNum;

    const clampedDay = Math.min(d, daysInMonth(y, m));
    const nextDate = new Date(y, m, mode === 'month' ? 1 : clampedDay, h, minVal, 0, 0);
    commitValue(formatReelValue(nextDate, mode));
  };

  // Snap minute display cleanly to nearest step
  const snappedMinute = useMemo(() => {
    const step = Math.max(1, Number(minuteStep) || 5);
    return Math.min(59, Math.round(dateObj.getMinutes() / step) * step) % 60;
  }, [dateObj, minuteStep]);

  return (
    <div
      role="group"
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      className={cn(
        'relative w-full rounded-[22px] border border-white/15 bg-[var(--bg-card)]/90 backdrop-blur-2xl px-3 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden',
        className
      )}
    >
      {/* Top glossy glass sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-white/[0.08] to-transparent"
      />

      {/* Active selection lens highlight bar */}
      <span
        aria-hidden="true"
        style={{
          height: ITEM_HEIGHT,
          top: `calc(12px + 20px + ${ITEM_HEIGHT * PAD_COUNT}px)`,
        }}
        className="pointer-events-none absolute inset-x-2.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_0_20px_var(--accent-glow,rgba(0,229,255,0.14))]"
      />

      <div className="relative z-10 flex items-center gap-1">
        <ReelColumn
          label="Month"
          options={monthOptions}
          selectedValue={dateObj.getMonth()}
          onSelect={(val) => updatePart('month', val)}
          widthClass="flex-[1.15] min-w-[66px]"
        />
        {mode !== 'month' && (
          <ReelColumn
            label="Day"
            options={dayOptions}
            selectedValue={dateObj.getDate()}
            onSelect={(val) => updatePart('day', val)}
            widthClass="flex-[0.85] min-w-[48px]"
          />
        )}
        <ReelColumn
          label="Year"
          options={yearOptions}
          selectedValue={dateObj.getFullYear()}
          onSelect={(val) => updatePart('year', val)}
          widthClass="flex-1 min-w-[62px]"
        />
        {mode === 'datetime' && (
          <>
            <span
              aria-hidden="true"
              className="mt-5 text-sm font-bold text-[var(--accent)]/70 select-none"
            >
              ·
            </span>
            <ReelColumn
              label="Hour"
              options={hourOptions}
              selectedValue={dateObj.getHours()}
              onSelect={(val) => updatePart('hour', val)}
              widthClass="flex-[0.85] min-w-[48px]"
            />
            <span
              aria-hidden="true"
              className="mt-5 text-sm font-bold text-[var(--text-muted)] select-none"
            >
              :
            </span>
            <ReelColumn
              label="Min"
              options={minuteOptions}
              selectedValue={snappedMinute}
              onSelect={(val) => updatePart('minute', val)}
              widthClass="flex-[0.85] min-w-[48px]"
            />
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Compact trigger button that opens GlassDateReel + contextual GlassButton presets
 * inside an accessible animated popover — ideal for existing modal forms & date filters.
 */
export function GlassDateReelField({
  value,
  onChange,
  mode = 'date', // 'date' | 'month' | 'datetime'
  minuteStep = 5,
  min,
  max,
  label = 'Select date',
  placeholder = 'Select date',
  presets = [], // [{ label, value, variant: 'orange' | 'liquid' | 'purple' }]
  disabled = false,
  className,
  align = 'left',
  clearable = false,
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 320 });
  const [controller] = useState(createDateInputController);
  const labelId = useId();
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const portalRef = useRef(null);
  const reducedMotion = useReducedMotion();

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popWidth = Math.min(340, window.innerWidth - 24);
    const estHeight = 365;
    let left = align === 'right' ? rect.right - popWidth : rect.left;
    left = Math.max(12, Math.min(left, window.innerWidth - popWidth - 12));
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const top =
      spaceBelow >= estHeight || rect.top < estHeight
        ? Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - estHeight - 12))
        : Math.max(12, rect.top - estHeight - 8);
    setCoords({ top, left, width: popWidth });
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePopoverPosition();
    const onResizeOrScroll = () => updatePopoverPosition();
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
    };
  }, [open, updatePopoverPosition]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      const inWrapper = wrapperRef.current?.contains(e.target);
      const inPortal = portalRef.current?.contains(e.target);
      if (!inWrapper && !inPortal) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const lang = getDocLang();

  const displayText = useMemo(() => {
    if (!value) return placeholder;
    const d = parseReelValue(value, mode);
    if (mode === 'month') {
      return d.toLocaleDateString(lang, { month: 'long', year: 'numeric' });
    }
    if (mode === 'date') {
      return d.toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    }
    return d.toLocaleString(lang, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }, [value, mode, placeholder, lang]);

  const presetStyle = (variant) => {
    if (variant === 'orange') {
      return {
        background: 'linear-gradient(135deg, #f97316, #ea580c)',
        color: '#ffffff',
        borderColor: 'rgba(251, 146, 60, 0.72)',
        boxShadow: '0 6px 18px rgba(249, 115, 22, 0.30)',
      };
    }
    if (variant === 'purple') {
      return {
        background: 'linear-gradient(135deg, #9333ea, #7e22ce)',
        color: '#ffffff',
        borderColor: 'rgba(192, 132, 252, 0.72)',
        boxShadow: '0 6px 18px rgba(147, 51, 234, 0.30)',
      };
    }
    return {
      background: 'rgba(255, 255, 255, 0.10)',
      color: 'var(--text-primary)',
      borderColor: 'rgba(255, 255, 255, 0.24)',
    };
  };

  return (
    <div ref={wrapperRef} className={cn('relative inline-block w-full', className)}>
      <div className="flex items-center gap-1">
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={label}
          onClick={() => setOpen((prev) => !prev)}
          className={cn(
            'flex-1 min-w-0 inline-flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
            open
              ? 'border-[var(--accent)] bg-[var(--bg-accent-soft)] text-[var(--text-primary)] shadow-[0_0_16px_var(--accent-glow,rgba(0,229,255,0.18))]'
              : 'border-[var(--border-subtle)] bg-black/30 text-[var(--text-primary)] hover:border-[var(--accent)]/50'
          )}
        >
          <span className="inline-flex items-center gap-2 min-w-0 truncate tabular-nums">
            {mode === 'datetime' ? (
              <Clock className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
            ) : (
              <Calendar className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
            )}
            <span className={cn('truncate', !value && 'text-[var(--text-muted)]')}>
              {displayText}
            </span>
          </span>
          <ChevronDown
            className={cn(
              'w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 transition-transform duration-150',
              open && 'rotate-180'
            )}
            aria-hidden="true"
          />
        </button>
        {clearable && value && !disabled && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => onChange?.('')}
            className="p-2 rounded-xl border border-[var(--border-subtle)] bg-black/25 text-[var(--text-muted)] hover:text-white hover:border-white/25 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={portalRef}
                role="dialog"
                aria-labelledby={labelId}
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                  zIndex: 9999,
                  pointerEvents: 'auto',
                }}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto rounded-[24px] border border-white/15 bg-[#0A0F14]/96 p-3 shadow-[0_28px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <span id={labelId} className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    {label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Done selecting date"
                    className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[10.5px] font-extrabold text-[#05090D] hover:brightness-110 transition cursor-pointer"
                  >
                    Done
                  </button>
                </div>

                <GlassDateReel
                  aria-labelledby={labelId}
                  controller={controller}
                  value={value || formatReelValue(parseReelValue(null, mode), mode)}
                  mode={mode}
                  minuteStep={minuteStep}
                  min={min}
                  max={max}
                  onValueChange={(nextVal) => onChange?.(nextVal)}
                />

                {presets.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                    {presets.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        style={presetStyle(p.variant)}
                        onClick={() => {
                          if (p.value === '') {
                            onChange?.('');
                            setOpen(false);
                          } else {
                            controller.setValue(p.value);
                          }
                        }}
                        className="rounded-xl border px-2.5 py-1 text-[10.5px] font-bold transition-all cursor-pointer active:scale-95 hover:brightness-110 backdrop-blur-md"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                )}

                <p
                  aria-live="polite"
                  className="text-center text-[11px] text-[var(--text-muted)] tabular-nums"
                >
                  {value ? displayText : 'Scroll reel or choose a preset'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

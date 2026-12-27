import { useId, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import {
  GlassButton,
  GlassDateReel,
  createDateInputController,
  toLocalDateTimeString,
} from '../liquid-glass.jsx';
import { Modal } from '../ui/Modal.jsx';
import { FormField, inputClass, secondaryBtnClass, primaryBtnClass } from '../ui/EmptyState.jsx';

const pad = (n) => String(n).padStart(2, '0');

const atDays = (days, hour = 9, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return toLocalDateTimeString(d);
};

const inOneHour = () => {
  const d = new Date();
  d.setHours(Math.min(23, d.getHours() + 1), 0, 0, 0);
  return toLocalDateTimeString(d);
};

const nextMonday = () => (8 - new Date().getDay()) % 7 || 7;

const getDocLang = () =>
  typeof document !== 'undefined' ? document.documentElement.lang || undefined : undefined;

/**
 * Pickup Scheduler Modal showcasing the full interactive Liquid Glass Date & Time Reel
 * with contextual orange, clear-liquid, and purple preset GlassButtons.
 */
export function SchedulePickupModal({ open, onClose, onSchedule }) {
  const reelLabelId = useId();
  const [controller] = useState(createDateInputController);
  const [dateTime, setDateTime] = useState(() => atDays(1, 9, 0));
  const [route, setRoute] = useState('Block A & Canteen');
  const [zones, setZones] = useState('Bin-W1, Bin-D2');
  const [stream, setStream] = useState('Wet');
  const [team, setTeam] = useState('Compost Unit');

  const when = dateTime ? new Date(dateTime) : null;
  const minNow = toLocalDateTimeString(new Date());

  const handleSubmit = (e) => {
    e.preventDefault();
    const d = when && !Number.isNaN(when.getTime()) ? when : new Date();
    const timeLabel = `${pad(d.getHours())}:${pad(d.getMinutes())} · ${d.toLocaleDateString(getDocLang(), {
      day: 'numeric',
      month: 'short',
    })}`;
    onSchedule?.({
      id: `sch-${Date.now()}`,
      time: timeLabel,
      route: route.trim() || 'Campus Route',
      zones: zones.trim() || 'Main Collection Point',
      stream,
      team: team.trim() || 'Pickup Squad',
      status: 'Scheduled',
      scheduled_iso: dateTime,
    });
    onClose?.();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule Waste Pickup"
      subtitle="Simulated round — choose exact pickup date & time using the Liquid Glass reel."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span
              id={reelLabelId}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]"
            >
              <CalendarClock className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              Pickup Date &amp; Time
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
              5-min steps
            </span>
          </div>

          <GlassDateReel
            aria-labelledby={reelLabelId}
            controller={controller}
            value={dateTime}
            mode="datetime"
            minuteStep={5}
            min={minNow}
            onValueChange={setDateTime}
          />

          <div className="flex flex-wrap justify-center gap-2">
            <GlassButton
              size="sm"
              material="tinted"
              style={{
                background: 'linear-gradient(135deg, #f97316, #ea580c)',
                color: '#ffffff',
                borderColor: 'rgba(251, 146, 60, 0.72)',
                boxShadow: '0 6px 18px rgba(249, 115, 22, 0.30)',
              }}
              onClick={() => controller.setValue(inOneHour())}
            >
              In an hour
            </GlassButton>
            <GlassButton
              size="sm"
              onClick={() => controller.setValue(atDays(1, 9, 0))}
            >
              Tomorrow, 9:00
            </GlassButton>
            <GlassButton
              size="sm"
              material="tinted"
              style={{
                background: 'linear-gradient(135deg, #9333ea, #7e22ce)',
                color: '#ffffff',
                borderColor: 'rgba(192, 132, 252, 0.72)',
                boxShadow: '0 6px 18px rgba(147, 51, 234, 0.30)',
              }}
              onClick={() => controller.setValue(atDays(nextMonday(), 9, 0))}
            >
              Monday, 9:00
            </GlassButton>
          </div>

          <p
            aria-live="polite"
            className="text-center text-xs font-medium text-[var(--text-secondary)] tabular-nums"
          >
            {when && !Number.isNaN(when.getTime())
              ? when.toLocaleString(getDocLang(), {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })
              : ''}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <FormField label="Route Name" required>
            <input
              type="text"
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              className={inputClass}
              required
            />
          </FormField>
          <FormField label="Zones / Bins" required>
            <input
              type="text"
              value={zones}
              onChange={(e) => setZones(e.target.value)}
              className={inputClass}
              required
            />
          </FormField>
          <FormField label="Waste Stream">
            <select value={stream} onChange={(e) => setStream(e.target.value)} className={inputClass}>
              <option value="Wet">Wet</option>
              <option value="Dry">Dry</option>
              <option value="Recyclable">Recyclable</option>
            </select>
          </FormField>
          <FormField label="Assigned Team" required>
            <input
              type="text"
              value={team}
              onChange={(e) => setTeam(e.target.value)}
              className={inputClass}
              required
            />
          </FormField>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>
            Cancel
          </button>
          <button type="submit" className={primaryBtnClass}>
            Save Schedule
          </button>
        </div>
      </form>
    </Modal>
  );
}

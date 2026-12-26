import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Link } from 'react-router-dom';
import { Bell, AlertTriangle, Droplets, Activity, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext.jsx';
import { formatDateTime, formatNumber } from '../lib/format.js';

export function NotificationDropdown() {
  const { overview, liveEvents } = useCampus();

  const elecAlerts = (overview?.electricity?.alerts || []).map((a) => ({
    id: `e-${a.id}`,
    kind: 'electricity',
    title: `${a.department_code || 'Dept'} · ${a.room_number}`,
    detail: a.alert_message || `Usage spike: ${formatNumber(a.kwh_used)} kWh`,
    to: '/electricity',
  }));

  const waterAlerts = (overview?.water?.alerts || []).map((w) => ({
    id: `w-${w.id}`,
    kind: 'water',
    title: `${w.department_code || 'Dept'} · ${w.tank_name}`,
    detail: `Leakage: ${formatNumber(w.liters_wasted)} L wasted (${w.tank_level_percent}%)`,
    to: '/water',
  }));

  const alerts = [...elecAlerts, ...waterAlerts];
  const badgeCount = alerts.length;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Notifications"
          className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border bg-white border-[#E3E8E5] text-[#4B5D55] hover:bg-[#F5F7F6] hover:text-[#1B4332] data-[state=open]:bg-[#EEF9F0] data-[state=open]:border-[#B7E4C7] data-[state=open]:text-[#1B4332] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/50"
        >
          <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
          {badgeCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white">
              {badgeCount > 9 ? '9+' : badgeCount}
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="animate-dropdown-in z-50 w-[340px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#DCE4DF] shadow-[0_12px_32px_rgba(27,67,50,0.14)] overflow-hidden focus:outline-none"
        >
          <div className="px-4 py-3 border-b border-[#EDF1EF] bg-[#F8FAF9] flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-[#12211B]">Notifications</p>
              <p className="text-[11px] text-[#61736B]">
                {badgeCount > 0
                  ? `${badgeCount} active campus alert${badgeCount > 1 ? 's' : ''}`
                  : 'All campus systems nominal'}
              </p>
            </div>
            <DropdownMenu.Item asChild>
              <Link
                to="/ai"
                className="text-[11.5px] font-semibold text-[#1B4332] hover:text-[#2D6A4F] inline-flex items-center gap-1 outline-none"
              >
                AI View <ArrowRight className="w-3 h-3" />
              </Link>
            </DropdownMenu.Item>
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-[#F0F4F2]">
            {alerts.length === 0 && liveEvents.length === 0 ? (
              <div className="px-4 py-9 text-center">
                <div className="w-10 h-10 rounded-full bg-[#EEF9F0] text-[#1B4332] flex items-center justify-center mx-auto mb-2.5">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-[#12211B]">You&apos;re all caught up</p>
                <p className="text-[11px] text-[#61736B] mt-0.5">
                  Anomaly alerts and live sensor events will appear here.
                </p>
              </div>
            ) : (
              <>
                {alerts.map((a) => (
                  <DropdownMenu.Item key={a.id} asChild>
                    <Link
                      to={a.to}
                      className="flex items-start gap-3 px-4 py-3 outline-none cursor-pointer data-[highlighted]:bg-[#F8FAF9] transition-colors"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          a.kind === 'water'
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-amber-50 text-amber-600'
                        }`}
                      >
                        {a.kind === 'water' ? (
                          <Droplets className="w-4 h-4" />
                        ) : (
                          <AlertTriangle className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#12211B] truncate">{a.title}</p>
                        <p className="text-[11.5px] text-[#54675F] mt-0.5 leading-snug">{a.detail}</p>
                      </div>
                    </Link>
                  </DropdownMenu.Item>
                ))}

                {liveEvents.slice(0, 5).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start gap-3 px-4 py-3 bg-[#FCFEFC]"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#EEF9F0] text-[#1B4332] flex items-center justify-center shrink-0 mt-0.5">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#12211B] truncate">{ev.title}</p>
                        <span className="text-[10px] text-[#73857D] shrink-0 tabular-nums">
                          {formatDateTime(ev.at).split(',')[1]?.trim()}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#61736B] mt-0.5 truncate">{ev.detail}</p>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Link } from 'react-router-dom';
import {
  Bell,
  Zap,
  Droplets,
  Recycle,
  ClipboardCheck,
  ArrowRight,
  CheckCheck,
  CheckCircle2,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext.jsx';
import { formatDateTime } from '../lib/format.js';
import { cn } from '../lib/utils.js';

const CAT_ICON = {
  electricity: { icon: Zap, cls: 'bg-amber-50 text-amber-700' },
  water: { icon: Droplets, cls: 'bg-sky-50 text-sky-700' },
  waste: { icon: Recycle, cls: 'bg-[#211A35] text-[#7C3AED]' },
  actions: { icon: ClipboardCheck, cls: 'bg-violet-50 text-violet-700' },
};

const SEV_DOT = {
  critical: 'bg-rose-500',
  warning: 'bg-amber-500',
  info: 'bg-emerald-500',
};

export function NotificationDropdown() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const preview = notifications.slice(0, 7);

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Notifications"
          className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border bg-white border-[#29293E] text-[#94A3B8] hover:bg-[#0B0B14] hover:text-[#7C3AED] data-[state=open]:bg-[#211A35] data-[state=open]:border-[#A78BFA] data-[state=open]:text-[#7C3AED] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/50"
        >
          <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-[#151525]">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="animate-dropdown-in z-50 w-[360px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#34344A] shadow-[0_12px_32px_rgba(124,58,237,0.14)] overflow-hidden focus:outline-none"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-[#25253A] bg-[#151525] flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-[#F8FAFC]">Notifications</p>
              <p className="text-[11px] text-[#94A3B8]">
                {unreadCount > 0
                  ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
                  : 'All caught up!'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#7C3AED] hover:bg-[#211A35] transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-[#25253A]">
            {preview.length === 0 ? (
              <div className="px-4 py-9 text-center">
                <div className="w-10 h-10 rounded-full bg-[#211A35] text-[#7C3AED] flex items-center justify-center mx-auto mb-2.5">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-[#F8FAFC]">No notifications yet</p>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">
                  Live Socket.IO alerts and campus updates appear here.
                </p>
              </div>
            ) : (
              preview.map((n) => {
                const meta = CAT_ICON[n.category] || CAT_ICON.actions;
                const Icon = meta.icon;
                return (
                  <DropdownMenu.Item key={n.id} asChild>
                    <Link
                      to={n.route || '/notifications'}
                      onClick={() => {
                        if (!n.read) markAsRead(n.id);
                      }}
                      className={cn(
                        'flex items-start gap-3 px-4 py-3 outline-none cursor-pointer data-[highlighted]:bg-[#151525] transition-colors',
                        !n.read && 'bg-[#211A35]/45'
                      )}
                    >
                      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5', meta.cls)}>
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {!n.read && (
                              <span
                                className={cn('w-2 h-2 rounded-full shrink-0', SEV_DOT[n.severity] || SEV_DOT.info)}
                                aria-label="Unread"
                              />
                            )}
                            <p className={cn('text-xs truncate', n.read ? 'font-medium text-[#94A3B8]' : 'font-bold text-[#F8FAFC]')}>
                              {n.title}
                            </p>
                          </div>
                          <span className="text-[9.5px] text-[#94A3B8] tabular-nums shrink-0">
                            {formatDateTime(n.timestamp).split(',')[1]?.trim()}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#94A3B8] line-clamp-2 leading-snug">
                          {n.detail}
                        </p>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <span className="text-[9.5px] uppercase font-bold text-[#94A3B8]">
                            {n.category}
                          </span>
                          <span className="text-[9px] font-bold px-1.5 rounded bg-white border border-[#29293E] text-[#94A3B8]">
                            {n.source === 'live' ? 'LIVE' : 'DEMO'}
                          </span>
                        </div>
                      </div>
                    </Link>
                  </DropdownMenu.Item>
                );
              })
            )}
          </div>

          {/* Footer Link */}
          <div className="px-4 py-2.5 border-t border-[#25253A] bg-[#151525]">
            <DropdownMenu.Item asChild>
              <Link
                to="/notifications"
                className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#C4B5FD] hover:text-white outline-none py-1 transition-colors"
              >
                View all notifications <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </DropdownMenu.Item>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

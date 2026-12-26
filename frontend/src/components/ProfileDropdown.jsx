import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  ClipboardCheck,
  Sparkles,
  LogIn,
  LogOut,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { canAccessRoute, getRoleConfig } from '../lib/roles.js';

export function ProfileDropdown() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initial = user?.name ? user.name.charAt(0).toUpperCase() : null;
  const roleCfg = user ? getRoleConfig(user.role) : null;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Profile menu"
          className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border bg-white border-[#E3E8E5] hover:bg-[#F5F7F6] data-[state=open]:bg-[#EEF9F0] data-[state=open]:border-[#B7E4C7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/50"
        >
          <span className="w-7 h-7 rounded-lg bg-[#1B4332] text-[#D8F3DC] text-xs font-bold flex items-center justify-center shrink-0">
            {initial || <UserIcon className="w-3.5 h-3.5" />}
          </span>
          <span className="hidden sm:block text-left leading-tight">
            <span className="block text-xs font-semibold text-[#12211B] max-w-[120px] truncate">
              {user?.name || 'Guest View'}
            </span>
            <span className="block text-[10px] font-medium text-[#61736B]">
              {roleCfg ? roleCfg.label : 'Guest Access'}
            </span>
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-[#61736B]" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="animate-dropdown-in z-50 w-64 bg-white rounded-2xl border border-[#DCE4DF] shadow-[0_12px_32px_rgba(27,67,50,0.14)] overflow-hidden focus:outline-none"
        >
          <div className="px-4 py-3 bg-[#F8FAF9] border-b border-[#EDF1EF]">
            <p className="text-xs font-bold text-[#12211B] truncate">
              {user?.name || 'Guest Visitor'}
            </p>
            <p className="text-[11px] text-[#61736B] truncate">
              {user?.email || 'Sign in to access role workspaces'}
            </p>
            {roleCfg && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EEF9F0] border border-[#B7E4C7] text-[10px] font-semibold text-[#1B4332]">
                  <ShieldCheck className="w-3 h-3" />
                  {roleCfg.label}
                </span>
                {user?.isDemo && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800 uppercase">
                    Demo
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="p-1.5 space-y-0.5">
            {canAccessRoute(user?.role, '/') && (
              <DropdownMenu.Item asChild>
                <Link
                  to="/"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#374840] outline-none cursor-pointer data-[highlighted]:bg-[#F2F6F4] data-[highlighted]:text-[#1B4332] transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#61736B]" />
                  Dashboard Overview
                </Link>
              </DropdownMenu.Item>
            )}
            {canAccessRoute(user?.role, '/ai') && (
              <DropdownMenu.Item asChild>
                <Link
                  to="/ai"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#374840] outline-none cursor-pointer data-[highlighted]:bg-[#F2F6F4] data-[highlighted]:text-[#1B4332] transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#61736B]" />
                  AI Insights & Chat
                </Link>
              </DropdownMenu.Item>
            )}
            {canAccessRoute(user?.role, '/actions') && (
              <DropdownMenu.Item asChild>
                <Link
                  to="/actions"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#374840] outline-none cursor-pointer data-[highlighted]:bg-[#F2F6F4] data-[highlighted]:text-[#1B4332] transition-colors"
                >
                  <ClipboardCheck className="w-4 h-4 text-[#61736B]" />
                  Actions & Complaints
                </Link>
              </DropdownMenu.Item>
            )}
          </div>

          <DropdownMenu.Separator className="h-px bg-[#EDF1EF]" />

          <div className="p-1.5 space-y-1">
            <DropdownMenu.Item asChild>
              <Link
                to="/login"
                className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-[#EEF9F0] text-xs font-semibold text-[#1B4332] outline-none cursor-pointer data-[highlighted]:bg-[#D8F3DC] transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                {user ? 'Switch Admin Role' : 'Sign In / Switch Role'}
              </Link>
            </DropdownMenu.Item>
            {user && (
              <DropdownMenu.Item
                onSelect={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 outline-none cursor-pointer data-[highlighted]:bg-rose-50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </DropdownMenu.Item>
            )}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

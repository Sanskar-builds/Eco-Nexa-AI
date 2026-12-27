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
          className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border bg-white border-[#29293E] hover:bg-[#0B0B14] data-[state=open]:bg-[#211A35] data-[state=open]:border-[#A78BFA] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/50"
        >
          <span className="w-7 h-7 rounded-lg bg-[#7C3AED] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initial || <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />}
          </span>
          <span className="hidden sm:block text-left leading-tight">
            <span className="block text-xs font-semibold text-[#F8FAFC] max-w-[120px] truncate">
              {user?.name || 'Guest View'}
            </span>
            <span className="block text-[10px] font-medium text-[#94A3B8]">
              {roleCfg ? roleCfg.label : 'Guest Access'}
            </span>
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="animate-dropdown-in z-50 w-64 bg-white rounded-2xl border border-[#34344A] shadow-[0_12px_32px_rgba(124,58,237,0.14)] overflow-hidden focus:outline-none"
        >
          <div className="px-4 py-3 bg-[#151525] border-b border-[#25253A]">
            <p className="text-xs font-bold text-[#F8FAFC] truncate">
              {user?.name || 'Guest Visitor'}
            </p>
            <p className="text-[11px] text-[#94A3B8] truncate">
              {user?.email || 'Sign in to access role workspaces'}
            </p>
            {roleCfg && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#211A35] border border-[#A78BFA] text-[10px] font-semibold text-[#7C3AED]">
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
            {canAccessRoute(user?.role, '/dashboard') && (
              <DropdownMenu.Item asChild>
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#E2E8F0] outline-none cursor-pointer data-[highlighted]:bg-[#1B1B30] data-[highlighted]:text-[#7C3AED] transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#94A3B8]" />
                  Dashboard Overview
                </Link>
              </DropdownMenu.Item>
            )}
            {canAccessRoute(user?.role, '/ai') && (
              <DropdownMenu.Item asChild>
                <Link
                  to="/ai"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#E2E8F0] outline-none cursor-pointer data-[highlighted]:bg-[#1B1B30] data-[highlighted]:text-[#7C3AED] transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#94A3B8]" />
                  AI Insights & Chat
                </Link>
              </DropdownMenu.Item>
            )}
            {canAccessRoute(user?.role, '/actions') && (
              <DropdownMenu.Item asChild>
                <Link
                  to="/actions"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#E2E8F0] outline-none cursor-pointer data-[highlighted]:bg-[#1B1B30] data-[highlighted]:text-[#7C3AED] transition-colors"
                >
                  <ClipboardCheck className="w-4 h-4 text-[#94A3B8]" />
                  Actions & Complaints
                </Link>
              </DropdownMenu.Item>
            )}
          </div>

          <DropdownMenu.Separator className="h-px bg-[#25253A]" />

          <div className="p-1.5 space-y-1">
            <DropdownMenu.Item asChild>
              <Link
                to="/login"
                className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-[#211A35] text-xs font-semibold text-[#7C3AED] outline-none cursor-pointer data-[highlighted]:bg-[#2E1F4D] transition-colors"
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

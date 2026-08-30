import { motion } from 'framer-motion';
import {
  ChevronLeft,
  GraduationCap,
  LogOut,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

import { EASE } from '@/animations/variants';
import { Avatar } from '@/components/ui/Avatar';
import { useAuth } from '@/context/AuthContext';
import { useUnreadCount } from '@/hooks/useNotifications';
import { paths } from '@/routes/paths';
import { visibleSections, type NavItem } from '@/routes/navigation';
import { cn } from '@/utils/cn';
import { humanize } from '@/utils/format';

interface SidebarProps {
  /** `desktop` is the persistent rail; `mobile` is the slide-in drawer. */
  variant: 'desktop' | 'mobile';
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate?: () => void;
}

export function Sidebar({
  variant,
  isCollapsed,
  onToggleCollapse,
  onNavigate,
}: SidebarProps) {
  const { user, role, signOut } = useAuth();
  const unreadCount = useUnreadCount();

  // The drawer is always full width — collapsing only applies to the rail.
  const collapsed = variant === 'desktop' && isCollapsed;
  // Unique per instance, otherwise the two sidebars fight over the same pill.
  const layoutId = `sidebar-active-${variant}`;

  const sections = visibleSections(role);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* ------------------------------- brand ------------------------------ */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center gap-3 border-b border-line/70 px-4',
          collapsed && 'justify-center px-0',
        )}
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-brand text-white shadow-soft">
          <GraduationCap className="h-5 w-5" aria-hidden />
        </span>

        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[15px] font-bold leading-tight text-ink">
              College AI
            </p>
            <p className="truncate text-[11px] text-ink-faint">Campus assistant</p>
          </div>
        ) : null}

        {variant === 'mobile' ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close menu"
            className="-mr-1 rounded-lg p-2 text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.07]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        ) : null}
      </div>

      {/* -------------------------------- nav ------------------------------- */}
      <nav
        aria-label="Main navigation"
        className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-4"
      >
        {sections.map((section) => (
          <div key={section.id} className="mb-5 last:mb-0">
            {section.label && !collapsed ? (
              <p className="t-label mb-2 px-3">{section.label}</p>
            ) : null}
            {section.label && collapsed ? (
              <div className="mx-3 mb-2 h-px bg-line" aria-hidden />
            ) : null}

            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.to}>
                  <SidebarLink
                    item={item}
                    collapsed={collapsed}
                    layoutId={layoutId}
                    badgeCount={item.showUnreadBadge ? unreadCount : 0}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* ------------------------------ account ----------------------------- */}
      <div className="shrink-0 border-t border-line/70 p-3">
        {!collapsed ? (
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-elevated/70 p-2.5">
            <Avatar name={user?.full_name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink">
                {user?.full_name ?? '—'}
              </p>
              <p className="truncate text-[11px] text-ink-faint">
                {humanize(role)}
                {user?.department ? ` · ${user.department}` : ''}
              </p>
            </div>
          </div>
        ) : (
          <div className="mb-2 flex justify-center">
            <Avatar name={user?.full_name} size="sm" />
          </div>
        )}

        <button
          type="button"
          onClick={signOut}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-danger-500/[0.08] hover:text-danger-500',
            collapsed && 'justify-center px-0',
          )}
          title="Sign out"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden />
          {!collapsed ? 'Sign out' : null}
        </button>

        {variant === 'desktop' ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-faint transition-colors hover:bg-ink/[0.05] hover:text-ink dark:hover:bg-white/[0.06]',
              collapsed && 'justify-center px-0',
            )}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px] shrink-0" aria-hidden />
            ) : (
              <ChevronLeft className="h-[18px] w-[18px] shrink-0" aria-hidden />
            )}
            {!collapsed ? 'Collapse' : null}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

interface SidebarLinkProps {
  item: NavItem;
  collapsed: boolean;
  layoutId: string;
  badgeCount: number;
  onNavigate?: () => void;
}

function SidebarLink({
  item,
  collapsed,
  layoutId,
  badgeCount,
  onNavigate,
}: SidebarLinkProps) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.to}
      // The dashboard lives at "/", which would otherwise match every route.
      end={item.to === paths.dashboard}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors duration-200',
          collapsed && 'justify-center px-0',
          isActive
            ? 'text-brand-600 dark:text-white'
            : 'text-ink-muted hover:bg-ink/[0.04] hover:text-ink dark:hover:bg-white/[0.05]',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <motion.span
              layoutId={layoutId}
              transition={{ duration: 0.28, ease: EASE }}
              className="absolute inset-0 rounded-xl bg-brand-500/[0.12] ring-1 ring-inset ring-brand-500/25 dark:bg-brand-500/[0.18]"
              aria-hidden
            />
          ) : null}

          <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" aria-hidden />

          {!collapsed ? (
            <span className="relative z-10 flex-1 truncate">{item.label}</span>
          ) : null}

          {badgeCount > 0 ? (
            <span
              className={cn(
                'relative z-10 grid min-w-[20px] place-items-center rounded-full bg-danger-500 px-1.5 text-[10.5px] font-bold text-white',
                collapsed && 'absolute -right-0.5 -top-0.5 min-w-[16px] px-1',
              )}
            >
              {badgeCount > 99 ? '99+' : badgeCount}
            </span>
          ) : null}
        </>
      )}
    </NavLink>
  );
}

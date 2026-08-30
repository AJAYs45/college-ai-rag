import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronRight,
  CornerDownLeft,
  LogOut,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { dropdown } from '@/animations/variants';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useClickOutside } from '@/hooks/useClickOutside';
import {
  useMarkNotificationRead,
  useNotifications,
  useUnreadCount,
} from '@/hooks/useNotifications';
import { navSections } from '@/routes/navigation';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { formatRelative, humanize } from '@/utils/format';

interface NavbarProps {
  onOpenMobileNav: () => void;
}

export function Navbar({ onOpenMobileNav }: NavbarProps) {
  const { user, role, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [openPanel, setOpenPanel] = useState<'notifications' | 'profile' | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useClickOutside(notificationsRef, () => setOpenPanel(null), openPanel === 'notifications');
  useClickOutside(profileRef, () => setOpenPanel(null), openPanel === 'profile');
  useClickOutside(searchRef, () => setSearchTerm(''), searchTerm.length > 0);

  const unreadCount = useUnreadCount();
  const { data: notifications, isPending: isLoadingNotifications } = useNotifications();
  const markRead = useMarkNotificationRead();

  /**
   * Search is navigational, not a data search: the backend exposes no
   * cross-entity search endpoint. It filters the app's own destinations, and
   * anything unmatched is handed to the AI assistant, which *is* a real search
   * over the knowledge base.
   */
  const matches = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (term.length === 0) return [];
    return navSections
      .flatMap((section) => section.items)
      .filter(
        (item) =>
          (!item.roles || (role !== null && item.roles.includes(role))) &&
          (item.label.toLowerCase().includes(term) ||
            item.hint?.toLowerCase().includes(term)),
      )
      .slice(0, 5);
  }, [searchTerm, role]);

  const askAssistant = () => {
    const query = searchTerm.trim();
    setSearchTerm('');
    navigate(paths.assistant, query ? { state: { prefill: query } } : undefined);
  };

  const recentNotifications = (notifications ?? []).slice(0, 6);

  return (
    <header className="glass sticky top-0 z-40 flex h-16 shrink-0 items-center gap-3 border-b border-line/70 px-4 sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label="Open navigation menu"
        className="-ml-1 rounded-xl p-2 text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink lg:hidden dark:hover:bg-white/[0.07]"
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>

      {/* ------------------------------- search ------------------------------ */}
      <div ref={searchRef} className="relative hidden min-w-0 flex-1 md:block">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
          aria-hidden
        />
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') askAssistant();
            if (event.key === 'Escape') setSearchTerm('');
          }}
          placeholder="Search pages, or press Enter to ask the AI…"
          aria-label="Search pages or ask the AI assistant"
          className="h-10 w-full max-w-md rounded-xl border border-line bg-surface/60 pl-10 pr-4 text-sm text-ink placeholder:text-ink-faint transition-all duration-200 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
        />

        <AnimatePresence>
          {searchTerm.trim().length > 0 ? (
            <motion.div
              variants={dropdown}
              initial="initial"
              animate="animate"
              exit="exit"
              className="glass-strong absolute left-0 top-12 w-full max-w-md overflow-hidden rounded-2xl p-2"
            >
              {matches.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setSearchTerm('')}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-muted transition-colors hover:bg-brand-500/[0.08] hover:text-ink"
                >
                  <item.icon className="h-4 w-4 shrink-0 text-brand-500" aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {item.label}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
                </Link>
              ))}

              {matches.length > 0 ? (
                <div className="my-1 h-px bg-line" aria-hidden />
              ) : null}

              <button
                type="button"
                onClick={askAssistant}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-ink-muted transition-colors hover:bg-brand-500/[0.08] hover:text-ink"
              >
                <Sparkles className="h-4 w-4 shrink-0 text-brand-500" aria-hidden />
                <span className="min-w-0 flex-1 truncate">
                  Ask the AI about “{searchTerm.trim()}”
                </span>
                <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="flex flex-1 items-center justify-end gap-1 md:flex-none">
        <Link
          to={paths.assistant}
          aria-label="Open the AI assistant"
          className="rounded-xl p-2.5 text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink md:hidden dark:hover:bg-white/[0.07]"
        >
          <Search className="h-[18px] w-[18px]" aria-hidden />
        </Link>

        {/* ----------------------------- theme ------------------------------ */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="relative rounded-xl p-2.5 text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.07]"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              initial={{ opacity: 0, rotate: -90, scale: 0.7 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 90, scale: 0.7 }}
              transition={{ duration: 0.2 }}
              className="block"
            >
              {theme === 'dark' ? (
                <Sun className="h-[18px] w-[18px]" aria-hidden />
              ) : (
                <Moon className="h-[18px] w-[18px]" aria-hidden />
              )}
            </motion.span>
          </AnimatePresence>
        </button>

        {/* -------------------------- notifications ------------------------- */}
        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenPanel((current) =>
                current === 'notifications' ? null : 'notifications',
              )
            }
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            aria-expanded={openPanel === 'notifications'}
            className="relative rounded-xl p-2.5 text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.07]"
          >
            <Bell className="h-[18px] w-[18px]" aria-hidden />
            {unreadCount > 0 ? (
              <span className="absolute right-1 top-1 grid min-w-[17px] place-items-center rounded-full bg-danger-500 px-1 text-[10px] font-bold leading-[17px] text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>

          <AnimatePresence>
            {openPanel === 'notifications' ? (
              <motion.div
                variants={dropdown}
                initial="initial"
                animate="animate"
                exit="exit"
                className="glass-strong absolute right-0 top-12 w-[min(92vw,360px)] overflow-hidden rounded-2xl"
              >
                <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
                  <p className="text-[13px] font-semibold text-ink">Notifications</p>
                  {unreadCount > 0 ? (
                    <Badge tone="danger" size="sm">
                      {unreadCount} new
                    </Badge>
                  ) : null}
                </div>

                <div className="max-h-[320px] overflow-y-auto">
                  {isLoadingNotifications ? (
                    <div className="space-y-3 p-4">
                      {Array.from({ length: 3 }).map((_, index) => (
                        <div key={index} className="space-y-2">
                          <div className="skeleton h-3.5 w-2/3" />
                          <div className="skeleton h-3 w-full" />
                        </div>
                      ))}
                    </div>
                  ) : recentNotifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-[13px] text-ink-faint">
                      You're all caught up.
                    </p>
                  ) : (
                    recentNotifications.map((notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => {
                          if (!notification.is_read) markRead.mutate(notification.id);
                        }}
                        className={cn(
                          'flex w-full gap-3 border-b border-line/50 px-4 py-3 text-left transition-colors last:border-0 hover:bg-brand-500/[0.06]',
                          !notification.is_read && 'bg-brand-500/[0.04]',
                        )}
                      >
                        <span
                          className={cn(
                            'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                            notification.is_read ? 'bg-transparent' : 'bg-brand-500',
                          )}
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink">
                            {notification.title}
                          </span>
                          <span className="mt-0.5 block line-clamp-2 text-[12.5px] leading-relaxed text-ink-muted">
                            {notification.body}
                          </span>
                          <span className="mt-1 block text-[11px] text-ink-faint">
                            {formatRelative(notification.created_at)}
                          </span>
                        </span>
                      </button>
                    ))
                  )}
                </div>

                <Link
                  to={paths.notifications}
                  onClick={() => setOpenPanel(null)}
                  className="block border-t border-line/70 px-4 py-3 text-center text-[13px] font-semibold text-brand-500 transition-colors hover:bg-brand-500/[0.06]"
                >
                  View all notifications
                </Link>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* ----------------------------- profile ---------------------------- */}
        <div ref={profileRef} className="relative ml-1">
          <button
            type="button"
            onClick={() =>
              setOpenPanel((current) => (current === 'profile' ? null : 'profile'))
            }
            aria-label="Account menu"
            aria-expanded={openPanel === 'profile'}
            className="flex items-center gap-2 rounded-xl p-1 transition-colors hover:bg-ink/[0.06] dark:hover:bg-white/[0.07]"
          >
            <Avatar name={user?.full_name} size="sm" />
          </button>

          <AnimatePresence>
            {openPanel === 'profile' ? (
              <motion.div
                variants={dropdown}
                initial="initial"
                animate="animate"
                exit="exit"
                className="glass-strong absolute right-0 top-12 w-[min(92vw,272px)] overflow-hidden rounded-2xl"
              >
                <div className="flex items-center gap-3 border-b border-line/70 p-4">
                  <Avatar name={user?.full_name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-ink">
                      {user?.full_name ?? '—'}
                    </p>
                    <p className="truncate text-[12px] text-ink-faint">
                      {user?.email ?? ''}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3">
                  <Badge tone="brand" size="sm">
                    {humanize(role)}
                  </Badge>
                  {user?.department ? (
                    <p className="mt-2 text-[12px] text-ink-muted">
                      {user.department}
                      {user.semester ? ` · Semester ${user.semester}` : ''}
                    </p>
                  ) : null}
                </div>

                <div className="border-t border-line/70 p-2">
                  <Link
                    to={paths.profile}
                    onClick={() => setOpenPanel(null)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-ink/[0.05] hover:text-ink dark:hover:bg-white/[0.06]"
                  >
                    <User className="h-4 w-4" aria-hidden />
                    View profile
                  </Link>
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-danger-500/[0.08] hover:text-danger-500"
                  >
                    <LogOut className="h-4 w-4" aria-hidden />
                    Sign out
                  </button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

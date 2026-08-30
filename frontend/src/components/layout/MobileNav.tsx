import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';

import { EASE } from '@/animations/variants';
import { useUnreadCount } from '@/hooks/useNotifications';
import { mobileNavItems } from '@/routes/navigation';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';

/**
 * Bottom tab bar for phones. Only the four highest-traffic destinations live
 * here; everything else stays in the drawer, which keeps targets thumb-sized.
 */
export function MobileNav() {
  const unreadCount = useUnreadCount();

  return (
    <nav
      aria-label="Primary"
      className="glass-strong fixed inset-x-0 bottom-0 z-40 flex h-16 items-stretch border-t border-line/70 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {mobileNavItems.map((item) => {
        const Icon = item.icon;
        const badgeCount = item.showUnreadBadge ? unreadCount : 0;

        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === paths.dashboard}
            className={({ isActive }) =>
              cn(
                'relative flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors',
                isActive ? 'text-brand-500' : 'text-ink-faint',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <motion.span
                    layoutId="mobile-nav-active"
                    transition={{ duration: 0.26, ease: EASE }}
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-gradient-brand"
                    aria-hidden
                  />
                ) : null}

                <span className="relative">
                  <Icon className="h-[20px] w-[20px]" aria-hidden />
                  {badgeCount > 0 ? (
                    <span className="absolute -right-1.5 -top-1 grid min-w-[15px] place-items-center rounded-full bg-danger-500 px-1 text-[9.5px] font-bold leading-[15px] text-white">
                      {badgeCount > 9 ? '9+' : badgeCount}
                    </span>
                  ) : null}
                </span>
                {item.label}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

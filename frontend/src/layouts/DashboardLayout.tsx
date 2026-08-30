import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { backdrop, drawerLeft, pageTransition } from '@/animations/variants';
import { MobileNav } from '@/components/layout/MobileNav';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';

const COLLAPSE_KEY = 'college-ai.sidebar-collapsed';

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

export function DashboardLayout() {
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(readCollapsed);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const toggleCollapse = useCallback(() => {
    setIsCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        /* non-fatal */
      }
      return next;
    });
  }, []);

  /* Close the drawer on navigation and lock scroll while it is open. */
  useEffect(() => {
    setIsDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isDrawerOpen]);

  return (
    <div className="flex min-h-[100dvh] bg-canvas">
      {/* ---------------------------- desktop rail --------------------------- */}
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? 80 : 272 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 hidden h-[100dvh] shrink-0 border-r border-line/70 bg-surface/50 backdrop-blur-xl lg:block"
      >
        <Sidebar
          variant="desktop"
          isCollapsed={isCollapsed}
          onToggleCollapse={toggleCollapse}
        />
      </motion.aside>

      {/* ---------------------------- mobile drawer -------------------------- */}
      <AnimatePresence>
        {isDrawerOpen ? (
          /*
            Must be a motion component — AnimatePresence only defers unmounting
            for motion children, and presence propagates down so the backdrop
            and panel both animate out.
          */
          <motion.div key="nav-drawer" className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              variants={backdrop}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => setIsDrawerOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.aside
              variants={drawerLeft}
              initial="initial"
              animate="animate"
              exit="exit"
              className="glass-strong relative h-full w-[286px] max-w-[86vw] border-r border-line/70"
            >
              <Sidebar
                variant="mobile"
                isCollapsed={false}
                onToggleCollapse={toggleCollapse}
                onNavigate={() => setIsDrawerOpen(false)}
              />
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ------------------------------- content ---------------------------- */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenMobileNav={() => setIsDrawerOpen(true)} />

        {/* pb-24 clears the mobile bottom bar; lg drops it. */}
        <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:pb-10">
          {/*
            Keyed on pathname so each route fades/slides in. `mode="wait"` would
            stall navigation on slow exits, so overlapping is intentional.
          */}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={location.pathname}
              variants={pageTransition}
              initial="initial"
              animate="animate"
              exit="exit"
              className="mx-auto w-full max-w-[1400px]"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <MobileNav />
    </div>
  );
}

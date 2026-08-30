import { motion } from 'framer-motion';
import { GraduationCap, MessageSquareText, ShieldCheck, Sparkles } from 'lucide-react';
import { Outlet } from 'react-router-dom';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { AnimatedBackground } from '@/components/common/AnimatedBackground';

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: 'Retrieval-grounded answers',
    body: 'Replies cite the college documents they came from, so you can check the source.',
  },
  {
    icon: MessageSquareText,
    title: 'One place for campus questions',
    body: 'Notices, placements, hostel rules and exam prep, all searchable in plain language.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-aware access',
    body: 'Students, teachers and admins each see exactly what they are permitted to.',
  },
] as const;

export function AuthLayout() {
  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-canvas px-4 py-10 sm:px-6">
      <AnimatedBackground />

      <div className="relative z-10 grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_minmax(0,440px)] lg:gap-16">
        {/* ---------------------- brand column (lg and up) --------------------- */}
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="hidden lg:block"
        >
          <motion.div variants={staggerItem} className="mb-10 flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-brand text-white shadow-glow">
              <GraduationCap className="h-6 w-6" aria-hidden />
            </span>
            <div>
              <p className="font-display text-lg font-bold leading-tight text-ink">
                College AI
              </p>
              <p className="text-[12.5px] text-ink-faint">Intelligent campus assistant</p>
            </div>
          </motion.div>

          <motion.h1 variants={staggerItem} className="t-display max-w-xl text-ink">
            Every answer your campus already has,{' '}
            <span className="text-gradient">one question away.</span>
          </motion.h1>

          <motion.p
            variants={staggerItem}
            className="t-body mt-5 max-w-lg text-[15px]"
          >
            Ask about syllabus, notices, placements or hostel rules and get an answer
            drawn from your college's own documents — with the sources attached.
          </motion.p>

          <ul className="mt-10 space-y-5">
            {HIGHLIGHTS.map((highlight) => (
              <motion.li
                key={highlight.title}
                variants={staggerItem}
                className="flex gap-4"
              >
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-500/[0.1] text-brand-500">
                  <highlight.icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-ink">{highlight.title}</p>
                  <p className="mt-0.5 max-w-md text-[13px] leading-relaxed text-ink-muted">
                    {highlight.body}
                  </p>
                </div>
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* ----------------------------- form column --------------------------- */}
        <div className="w-full justify-self-center">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

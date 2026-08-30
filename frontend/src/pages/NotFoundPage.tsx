import { motion } from 'framer-motion';
import { ArrowLeft, Compass, Sparkles } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { slideUp } from '@/animations/variants';
import { Button } from '@/components/ui/Button';
import { paths } from '@/routes/paths';

export function NotFoundPage() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <motion.div
      variants={slideUp}
      initial="initial"
      animate="animate"
      className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center"
    >
      <span className="mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-brand-500/[0.1] text-brand-500">
        <Compass className="h-7 w-7" aria-hidden />
      </span>

      <p className="t-label mb-2 text-ink-faint">Error 404</p>
      <h1 className="t-title mb-3">This page doesn't exist</h1>
      <p className="t-body mb-2 text-ink-muted">
        Nothing is mapped to{' '}
        <code className="t-mono rounded-md bg-elevated px-1.5 py-0.5 text-[13px]">
          {location.pathname}
        </code>
        .
      </p>
      <p className="t-body mb-8 text-ink-faint">
        Check the address, or ask the assistant — it can usually point you at the
        right notice or document.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="secondary"
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden />}
          onClick={() => navigate(-1)}
        >
          Go back
        </Button>
        <Link to={paths.assistant}>
          <Button leftIcon={<Sparkles className="h-4 w-4" aria-hidden />} fullWidth>
            Ask the assistant
          </Button>
        </Link>
      </div>
    </motion.div>
  );
}

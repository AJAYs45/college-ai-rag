import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { FlaskConical, Info, Mic, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/context/AuthContext';
import { useGenerateVivaSet } from '@/hooks/useViva';
import { paths } from '@/routes/paths';
import { formatRelative } from '@/utils/format';
import { vivaIndex } from '@/utils/localIndex';

function wholeNumber(max: number) {
  return z
    .string()
    .min(1, 'Required')
    .refine((value) => {
      const parsed = Number(value);
      return Number.isInteger(parsed) && parsed >= 1 && parsed <= max;
    }, `Enter a whole number from 1 to ${max}`);
}

const schema = z.object({
  department: z.string().min(1, 'Department is required by the API'),
  subject: z.string().min(1, 'Subject is required by the API'),
  lab: z.string().optional(),
  experiment: z.string().min(1, 'Name the experiment you are being examined on'),
  num_questions: wholeNumber(25),
});

type FormValues = z.infer<typeof schema>;

export function VivaPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const generate = useGenerateVivaSet();

  const [localEntries, setLocalEntries] = useState(() => vivaIndex.list());

  const defaults: FormValues = {
    // Prefill from the signed-in user's profile — both fields are mandatory.
    department: user?.department ?? '',
    subject: '',
    lab: '',
    experiment: '',
    num_questions: '10',
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const set = await generate.mutateAsync({
        department: values.department.trim(),
        subject: values.subject.trim(),
        lab: values.lab?.trim() || null,
        experiment: values.experiment.trim(),
        num_questions: Number(values.num_questions),
      });
      setLocalEntries(vivaIndex.list());
      navigate(paths.vivaDetail(set.id));
    } catch {
      // Toast already raised by the hook.
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Lab work"
        title="Viva preparation"
        description="Likely examiner questions for an experiment, each with a model answer and the mistake students usually make."
        icon={<Mic className="h-5 w-5" aria-hidden />}
      />

      {/*
        Scope note: the viva router is generate + fetch-by-id. Nothing evaluates
        a spoken or typed answer, and there is no list endpoint.
      */}
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          These are study sets, not a mock exam — the API has no endpoint that
          marks or scores your spoken answers, and no endpoint that lists sets, so
          the ones below are remembered by this browser only.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* ----------------------------- generator ---------------------------- */}
        <Card padding="lg" className="lg:col-span-3">
          <CardHeader
            icon={<FlaskConical className="h-5 w-5" aria-hidden />}
            title="Generate a question set"
            description="Grounded in your lab manual when one is indexed for the subject"
          />

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void onSubmit();
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Department"
                placeholder="Computer Engineering"
                error={errors.department?.message}
                {...register('department')}
              />
              <Input
                label="Subject"
                placeholder="Data Structures"
                error={errors.subject?.message}
                {...register('subject')}
              />
              <Input
                label="Lab"
                placeholder="Optional — e.g. DS Lab"
                {...register('lab')}
              />
              <Input
                label="Questions"
                type="number"
                min={1}
                max={25}
                error={errors.num_questions?.message}
                {...register('num_questions')}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Experiment"
                  placeholder="Implementation of a circular queue"
                  hint="Be specific — this is what retrieval and the questions are built around."
                  error={errors.experiment?.message}
                  {...register('experiment')}
                />
              </div>
            </div>

            <Button
              type="submit"
              fullWidth
              isLoading={generate.isPending}
              loadingText="Preparing questions…"
              leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
            >
              Generate questions
            </Button>

            <p className="text-[12.5px] leading-relaxed text-ink-faint">
              If no lab manual is indexed for this subject the set is still
              generated, but it will be marked{' '}
              <span className="font-medium text-ink">not grounded</span> so you
              know it came from general knowledge rather than your material.
            </p>
          </form>
        </Card>

        {/* ---------------------------- recent sets --------------------------- */}
        <Card padding="lg" className="lg:col-span-2">
          <CardHeader
            icon={<Mic className="h-5 w-5" aria-hidden />}
            title="Your sets"
            description="Kept on this device"
          />

          {localEntries.length === 0 ? (
            <EmptyState
              icon={<FlaskConical className="h-5 w-5" aria-hidden />}
              title="No sets yet"
              description="Generate one and it will be listed here so you can revisit it before the viva."
            />
          ) : (
            <motion.ul
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="space-y-2"
            >
              {localEntries.map((entry) => (
                <motion.li key={entry.id} variants={staggerItem} className="relative">
                  <Link
                    to={paths.vivaDetail(entry.id)}
                    className="block rounded-xl border border-line bg-elevated/40 px-3.5 py-3 pr-10 transition-colors hover:border-brand-400/50 hover:bg-brand-500/[0.04]"
                  >
                    <span className="block truncate text-[13.5px] font-semibold text-ink">
                      {entry.title}
                    </span>
                    {entry.subtitle ? (
                      <span className="block truncate text-[12px] text-ink-faint">
                        {entry.subtitle}
                      </span>
                    ) : null}
                    <span className="mt-0.5 block text-[11.5px] text-ink-faint">
                      {formatRelative(entry.createdAt)}
                    </span>
                  </Link>

                  <button
                    type="button"
                    aria-label={`Remove ${entry.title} from this list`}
                    title="Remove from this list (the set itself is not deleted)"
                    onClick={() => setLocalEntries(vivaIndex.forget(entry.id))}
                    className="absolute right-2 top-2.5 grid h-7 w-7 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.06]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </Card>
      </div>
    </div>
  );
}

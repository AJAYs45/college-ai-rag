import { motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  CalendarClock,
  Building2,
  FileText,
  GraduationCap,
  IndianRupee,
  Info,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import { staggerContainer, staggerItem } from '@/animations/variants';
import {
  OpportunityCreateDialog,
  type OpportunityKind,
} from '@/components/placements/OpportunityCreateDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { useAuth } from '@/context/AuthContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  useInternships,
  usePlacements,
  useScholarships,
} from '@/hooks/usePlacements';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { daysUntil, formatDate } from '@/utils/format';

/* -------------------------------------------------------------------------- */
/* Shared bits                                                                */
/* -------------------------------------------------------------------------- */

/** Deadline chip that turns urgent as the date approaches, grey once it passes. */
function Deadline({ value, label }: { value: string | null | undefined; label: string }) {
  if (!value) {
    return <span className="text-[12px] text-ink-faint">No {label.toLowerCase()} given</span>;
  }

  const days = daysUntil(value);
  const isClosed = days !== null && days < 0;
  const isUrgent = days !== null && days >= 0 && days <= 7;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium',
        isClosed
          ? 'bg-ink/[0.05] text-ink-faint dark:bg-white/[0.06]'
          : isUrgent
            ? 'bg-danger-500/[0.08] text-danger-600 dark:text-danger-400'
            : 'bg-elevated text-ink-muted',
      )}
    >
      <CalendarClock className="h-3.5 w-3.5" aria-hidden />
      {isClosed
        ? `Closed ${formatDate(value)}`
        : days === 0
          ? `${label} today`
          : days === 1
            ? `${label} tomorrow`
            : `${label} ${formatDate(value)}`}
      {isUrgent && days !== null && days > 1 ? (
        <span className="tabular-nums">· {days}d left</span>
      ) : null}
    </span>
  );
}

function DetailRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted">
      <span className="text-ink-faint [&>svg]:h-3.5 [&>svg]:w-3.5" aria-hidden>
        {icon}
      </span>
      {children}
    </span>
  );
}

function DepartmentChips({ departments }: { departments: string[] | null | undefined }) {
  if (!departments || departments.length === 0) {
    return <Badge tone="neutral">Open to all departments</Badge>;
  }
  return (
    <>
      {departments.map((department) => (
        <Badge key={department} tone="brand">
          {department}
        </Badge>
      ))}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

const TAB_TO_KIND: Record<string, OpportunityKind> = {
  placements: 'placement',
  internships: 'internship',
  scholarships: 'scholarship',
};

type TabValue = 'placements' | 'internships' | 'scholarships';

export function PlacementsPage() {
  const { user, isStaff } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<TabValue>('placements');
  const [department, setDepartment] = useState('');
  const debouncedDepartment = useDebouncedValue(department, 350);
  const [createKind, setCreateKind] = useState<OpportunityKind | null>(null);

  const placementsQuery = usePlacements(debouncedDepartment);
  const internshipsQuery = useInternships(debouncedDepartment);
  const scholarshipsQuery = useScholarships();

  const placements = placementsQuery.data ?? [];
  const internships = internshipsQuery.data ?? [];
  const scholarships = scholarshipsQuery.data ?? [];

  const isFiltering = department.trim().length > 0;
  const showsDepartmentFilter = tab !== 'scholarships';

  const activeQuery =
    tab === 'placements'
      ? placementsQuery
      : tab === 'internships'
        ? internshipsQuery
        : scholarshipsQuery;

  const tabs: TabItem<TabValue>[] = [
    {
      value: 'placements',
      label: 'Placements',
      icon: <Briefcase aria-hidden />,
      count: placementsQuery.data ? placements.length : undefined,
    },
    {
      value: 'internships',
      label: 'Internships',
      icon: <GraduationCap aria-hidden />,
      count: internshipsQuery.data ? internships.length : undefined,
    },
    {
      value: 'scholarships',
      label: 'Scholarships',
      icon: <Award aria-hidden />,
      count: scholarshipsQuery.data ? scholarships.length : undefined,
    },
  ];

  const askAssistant = (prompt: string) =>
    navigate(paths.assistant, { state: { prefill: prompt } });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Opportunities"
        title="Placements & scholarships"
        description="Openings, internships and funding published by the placement cell."
        icon={<Briefcase className="h-5 w-5" aria-hidden />}
        meta={activeQuery.isFetching && activeQuery.data ? <Spinner size="sm" /> : null}
        actions={
          isStaff ? (
            <Button
              leftIcon={<Plus className="h-4 w-4" aria-hidden />}
              onClick={() => setCreateKind(TAB_TO_KIND[tab] ?? 'placement')}
            >
              Post{' '}
              {tab === 'placements'
                ? 'a placement'
                : tab === 'internships'
                  ? 'an internship'
                  : 'a scholarship'}
            </Button>
          ) : null
        }
      />

      {/*
        Scope note: the placement router is create + list only. There is no
        application, shortlist or interview-status endpoint anywhere in the API.
      */}
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          This is a notice board — the API has no endpoint for applying, tracking
          a shortlist or recording interview rounds, so apply through whatever
          channel the listing describes. Everything posted here is also indexed
          for the assistant, so you can ask it questions like “which placements am
          I eligible for?”.
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs items={tabs} value={tab} onChange={setTab} layoutId="placement-tabs" />

        {showsDepartmentFilter ? (
          <div className="flex items-center gap-2">
            <div className="w-full sm:w-64">
              <Input
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                placeholder="Filter by department…"
                aria-label="Filter by eligible department"
                leftIcon={<Search className="h-4 w-4" aria-hidden />}
                rightSlot={
                  isFiltering ? (
                    <button
                      type="button"
                      onClick={() => setDepartment('')}
                      aria-label="Clear department filter"
                      className="grid h-6 w-6 place-items-center rounded-md text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.06]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  ) : null
                }
              />
            </div>

            {/* Exact-match filter, so offering the user's own value saves typos. */}
            {user?.department && user.department !== department ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setDepartment(user.department ?? '')}
              >
                {user.department}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* ============================== placements ============================ */}
      {tab === 'placements' ? (
        placementsQuery.isPending ? (
          <CardGridSkeleton />
        ) : placementsQuery.isError ? (
          <ErrorState
            error={placementsQuery.error}
            title="Couldn't load placements"
            onRetry={() => void placementsQuery.refetch()}
            isRetrying={placementsQuery.isFetching}
          />
        ) : placements.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" aria-hidden />}
            title={isFiltering ? `Nothing for “${department.trim()}”` : 'No openings yet'}
            description={
              isFiltering
                ? 'The department filter is an exact match on the eligibility list. Try the exact spelling, or clear it to see everything.'
                : 'When the placement cell posts an opening it will appear here straight away.'
            }
            action={
              isFiltering ? (
                <Button variant="secondary" size="sm" onClick={() => setDepartment('')}>
                  Clear filter
                </Button>
              ) : isStaff ? (
                <Button size="sm" onClick={() => setCreateKind('placement')}>
                  Post an opening
                </Button>
              ) : null
            }
            size="page"
          />
        ) : (
          <motion.ul
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="grid gap-4 lg:grid-cols-2"
          >
            {placements.map((placement) => (
              <motion.li key={placement.id} variants={staggerItem}>
                <Card padding="md" className="flex h-full flex-col">
                  <div className="mb-3 flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/[0.1] text-brand-600 dark:text-brand-300">
                      <Building2 className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15.5px] font-semibold leading-snug text-ink">
                        {placement.company_name}
                      </h3>
                      <p className="text-[13px] text-ink-muted">{placement.job_role}</p>
                    </div>
                    {placement.package ? (
                      <Badge tone="success">{placement.package}</Badge>
                    ) : null}
                  </div>

                  {placement.description ? (
                    <p className="mb-3 whitespace-pre-line text-[13px] leading-relaxed text-ink-muted">
                      {placement.description}
                    </p>
                  ) : null}

                  <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    {placement.min_cgpa ? (
                      <DetailRow icon={<GraduationCap aria-hidden />}>
                        CGPA {placement.min_cgpa}+
                      </DetailRow>
                    ) : null}
                    {placement.package ? (
                      <DetailRow icon={<IndianRupee aria-hidden />}>
                        {placement.package}
                      </DetailRow>
                    ) : null}
                  </div>

                  <div className="mb-4 flex flex-wrap items-center gap-1.5">
                    <DepartmentChips departments={placement.eligible_departments} />
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
                    <Deadline value={placement.application_deadline} label="Apply by" />
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
                      onClick={() =>
                        askAssistant(
                          `Am I eligible for the ${placement.job_role} opening at ${placement.company_name}, and how should I prepare for it?`,
                        )
                      }
                    >
                      Ask about this
                    </Button>
                  </div>
                </Card>
              </motion.li>
            ))}
          </motion.ul>
        )
      ) : null}

      {/* ============================= internships =========================== */}
      {tab === 'internships' ? (
        internshipsQuery.isPending ? (
          <CardGridSkeleton />
        ) : internshipsQuery.isError ? (
          <ErrorState
            error={internshipsQuery.error}
            title="Couldn't load internships"
            onRetry={() => void internshipsQuery.refetch()}
            isRetrying={internshipsQuery.isFetching}
          />
        ) : internships.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="h-6 w-6" aria-hidden />}
            title={isFiltering ? `Nothing for “${department.trim()}”` : 'No internships yet'}
            description={
              isFiltering
                ? 'Try the exact department spelling used on the listing, or clear the filter.'
                : 'Internship postings will show up here as soon as they are published.'
            }
            action={
              isFiltering ? (
                <Button variant="secondary" size="sm" onClick={() => setDepartment('')}>
                  Clear filter
                </Button>
              ) : isStaff ? (
                <Button size="sm" onClick={() => setCreateKind('internship')}>
                  Post an internship
                </Button>
              ) : null
            }
            size="page"
          />
        ) : (
          <motion.ul
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="grid gap-4 lg:grid-cols-2"
          >
            {internships.map((internship) => (
              <motion.li key={internship.id} variants={staggerItem}>
                <Card padding="md" className="flex h-full flex-col">
                  <div className="mb-3 flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-500/[0.1] text-accent-500">
                      <GraduationCap className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15.5px] font-semibold leading-snug text-ink">
                        {internship.company_name}
                      </h3>
                      <p className="text-[13px] text-ink-muted">{internship.role}</p>
                    </div>
                    {internship.stipend ? (
                      <Badge tone="success">{internship.stipend}</Badge>
                    ) : null}
                  </div>

                  {internship.description ? (
                    <p className="mb-3 whitespace-pre-line text-[13px] leading-relaxed text-ink-muted">
                      {internship.description}
                    </p>
                  ) : null}

                  {internship.duration ? (
                    <div className="mb-3">
                      <DetailRow icon={<CalendarClock aria-hidden />}>
                        {internship.duration}
                      </DetailRow>
                    </div>
                  ) : null}

                  <div className="mb-4 flex flex-wrap items-center gap-1.5">
                    <DepartmentChips departments={internship.eligible_departments} />
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
                    <Deadline value={internship.application_deadline} label="Apply by" />
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
                      onClick={() =>
                        askAssistant(
                          `What should I know before applying for the ${internship.role} internship at ${internship.company_name}?`,
                        )
                      }
                    >
                      Ask about this
                    </Button>
                  </div>
                </Card>
              </motion.li>
            ))}
          </motion.ul>
        )
      ) : null}

      {/* ============================ scholarships =========================== */}
      {tab === 'scholarships' ? (
        scholarshipsQuery.isPending ? (
          <CardGridSkeleton />
        ) : scholarshipsQuery.isError ? (
          <ErrorState
            error={scholarshipsQuery.error}
            title="Couldn't load scholarships"
            onRetry={() => void scholarshipsQuery.refetch()}
            isRetrying={scholarshipsQuery.isFetching}
          />
        ) : scholarships.length === 0 ? (
          <EmptyState
            icon={<Award className="h-6 w-6" aria-hidden />}
            title="No scholarships listed"
            description="Funding opportunities published by the office will appear here, with eligibility and the documents you need."
            action={
              isStaff ? (
                <Button size="sm" onClick={() => setCreateKind('scholarship')}>
                  Post a scholarship
                </Button>
              ) : null
            }
            size="page"
          />
        ) : (
          <motion.ul
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="grid gap-4 lg:grid-cols-2"
          >
            {scholarships.map((scholarship) => (
              <motion.li key={scholarship.id} variants={staggerItem}>
                <Card padding="md" className="flex h-full flex-col">
                  <div className="mb-3 flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-success-500/[0.1] text-success-500">
                      <Award className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15.5px] font-semibold leading-snug text-ink">
                        {scholarship.name}
                      </h3>
                      {scholarship.eligibility ? (
                        <p className="text-[13px] text-ink-muted">
                          {scholarship.eligibility}
                        </p>
                      ) : null}
                    </div>
                    {scholarship.amount ? (
                      <Badge tone="success">{scholarship.amount}</Badge>
                    ) : null}
                  </div>

                  {scholarship.description ? (
                    <p className="mb-3 whitespace-pre-line text-[13px] leading-relaxed text-ink-muted">
                      {scholarship.description}
                    </p>
                  ) : null}

                  {scholarship.required_documents &&
                  scholarship.required_documents.length > 0 ? (
                    <div className="mb-4 rounded-xl border border-line bg-elevated/50 px-3.5 py-3">
                      <p className="t-label mb-2 flex items-center gap-1.5 text-ink-faint">
                        <FileText className="h-3.5 w-3.5" aria-hidden />
                        Documents to gather
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {scholarship.required_documents.map((document) => (
                          <Badge key={document} tone="neutral">
                            {document}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
                    <Deadline value={scholarship.last_date} label="Closes" />
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
                      onClick={() =>
                        askAssistant(
                          `Explain the ${scholarship.name} scholarship — who is eligible and what do I need to submit?`,
                        )
                      }
                    >
                      Ask about this
                    </Button>
                  </div>
                </Card>
              </motion.li>
            ))}
          </motion.ul>
        )
      ) : null}

      {isStaff ? (
        <OpportunityCreateDialog
          isOpen={createKind !== null}
          kind={createKind ?? 'placement'}
          onClose={() => setCreateKind(null)}
        />
      ) : null}
    </div>
  );
}

function CardGridSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {[0, 1, 2, 3].map((index) => (
        <SkeletonCard key={index} lines={3} />
      ))}
    </div>
  );
}

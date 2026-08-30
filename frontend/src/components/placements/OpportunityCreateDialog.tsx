import { zodResolver } from '@hookform/resolvers/zod';
import { Info, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import {
  useCreateInternship,
  useCreatePlacement,
  useCreateScholarship,
} from '@/hooks/usePlacements';
import type {
  InternshipCreate,
  PlacementCreate,
  ScholarshipCreate,
} from '@/types/api';

export type OpportunityKind = 'placement' | 'internship' | 'scholarship';

const FORM_ID = 'opportunity-create-form';

/** "CSE, IT , ECE" -> ["CSE", "IT", "ECE"]; empty -> null (the API default). */
function toList(value: string | undefined): string[] | null {
  const items = (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length > 0 ? items : null;
}

/** Empty text fields are sent as null rather than "" so the column stays clean. */
function orNull(value: string | undefined): string | null {
  return value?.trim() ? value.trim() : null;
}

/* Deadlines come from <input type="date">, i.e. "2026-09-15". Pydantic widens
   that to a datetime at midnight, so the plain date string is a valid payload. */
const dateField = z.string().optional();

const COPY: Record<
  OpportunityKind,
  { title: string; description: string; cta: string }
> = {
  placement: {
    title: 'Post a placement',
    description: 'A full-time opening students can see on their placement board.',
    cta: 'Publish opening',
  },
  internship: {
    title: 'Post an internship',
    description: 'A short-term role, with duration and stipend if you have them.',
    cta: 'Publish internship',
  },
  scholarship: {
    title: 'Post a scholarship',
    description: 'Eligibility, amount and the documents students need to gather.',
    cta: 'Publish scholarship',
  },
};

export interface OpportunityCreateDialogProps {
  isOpen: boolean;
  kind: OpportunityKind;
  onClose: () => void;
}

/**
 * POST /placements | /internships | /scholarships — teacher/admin only.
 *
 * One dialog, three field sets. Each set owns its own `useForm` so the schemas
 * stay honest about which fields the API actually requires; the mutations live
 * here in the parent so the footer button can show a single pending state.
 *
 * The forms are only mounted while the dialog is open (Modal unmounts its
 * children on close), so they start clean on every open without a reset effect.
 */
export function OpportunityCreateDialog({
  isOpen,
  kind,
  onClose,
}: OpportunityCreateDialogProps) {
  const createPlacement = useCreatePlacement();
  const createInternship = useCreateInternship();
  const createScholarship = useCreateScholarship();

  const isPending =
    createPlacement.isPending ||
    createInternship.isPending ||
    createScholarship.isPending;

  const copy = COPY[kind];

  const submitPlacement = async (payload: PlacementCreate) => {
    try {
      await createPlacement.mutateAsync(payload);
      onClose();
    } catch {
      // Toast already raised by the hook; keep the inputs for a retry.
    }
  };

  const submitInternship = async (payload: InternshipCreate) => {
    try {
      await createInternship.mutateAsync(payload);
      onClose();
    } catch {
      /* handled by the hook */
    }
  };

  const submitScholarship = async (payload: ScholarshipCreate) => {
    try {
      await createScholarship.mutateAsync(payload);
      onClose();
    } catch {
      /* handled by the hook */
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isPending ? () => undefined : onClose}
      size="lg"
      title={copy.title}
      description={copy.description}
      closeOnBackdrop={!isPending}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          {/* `form` lets the footer button submit the form in the scroll area. */}
          <Button
            type="submit"
            form={FORM_ID}
            isLoading={isPending}
            loadingText="Publishing…"
            leftIcon={<Plus className="h-4 w-4" aria-hidden />}
          >
            {copy.cta}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {kind === 'placement' ? (
          <PlacementFields onSubmit={submitPlacement} />
        ) : kind === 'internship' ? (
          <InternshipFields onSubmit={submitInternship} />
        ) : (
          <ScholarshipFields onSubmit={submitScholarship} />
        )}

        <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
          <p className="text-[12.5px] leading-relaxed text-ink-muted">
            Department filtering is an exact match against this list, so use the
            same spelling your college uses elsewhere. Leaving it empty means the
            listing shows for everyone.
          </p>
        </div>
      </div>
    </Modal>
  );
}

/* ========================================================================== */
/* Placement                                                                  */
/* ========================================================================== */

const placementSchema = z.object({
  company_name: z.string().min(1, 'Company name is required'),
  job_role: z.string().min(1, 'Job role is required'),
  package: z.string().optional(),
  min_cgpa: z.string().optional(),
  eligible_departments: z.string().optional(),
  application_deadline: dateField,
  description: z.string().optional(),
});

type PlacementFormValues = z.infer<typeof placementSchema>;

function PlacementFields({
  onSubmit,
}: {
  onSubmit: (payload: PlacementCreate) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PlacementFormValues>({
    resolver: zodResolver(placementSchema),
    defaultValues: {
      company_name: '',
      job_role: '',
      package: '',
      min_cgpa: '',
      eligible_departments: '',
      application_deadline: '',
      description: '',
    },
  });

  const handle = handleSubmit(async (values) =>
    onSubmit({
      company_name: values.company_name.trim(),
      job_role: values.job_role.trim(),
      package: orNull(values.package),
      min_cgpa: orNull(values.min_cgpa),
      eligible_departments: toList(values.eligible_departments),
      application_deadline: orNull(values.application_deadline),
      description: orNull(values.description),
    }),
  );

  return (
    <form
      id={FORM_ID}
      onSubmit={(event) => {
        event.preventDefault();
        void handle();
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <Input
        label="Company"
        placeholder="Infosys"
        error={errors.company_name?.message}
        {...register('company_name')}
      />
      <Input
        label="Job role"
        placeholder="Systems Engineer"
        error={errors.job_role?.message}
        {...register('job_role')}
      />
      <Input label="Package" placeholder="e.g. 6.5 LPA" {...register('package')} />
      <Input label="Minimum CGPA" placeholder="e.g. 7.0" {...register('min_cgpa')} />
      <Input
        label="Eligible departments"
        placeholder="Comma separated — e.g. CSE, IT"
        {...register('eligible_departments')}
      />
      <Input
        label="Application deadline"
        type="date"
        {...register('application_deadline')}
      />
      <div className="sm:col-span-2">
        <Textarea
          label="Details"
          rows={4}
          placeholder="Selection process, bond, location, anything students should read before applying."
          {...register('description')}
        />
      </div>
    </form>
  );
}

/* ========================================================================== */
/* Internship                                                                 */
/* ========================================================================== */

const internshipSchema = z.object({
  company_name: z.string().min(1, 'Company name is required'),
  role: z.string().min(1, 'Role is required'),
  duration: z.string().optional(),
  stipend: z.string().optional(),
  eligible_departments: z.string().optional(),
  application_deadline: dateField,
  description: z.string().optional(),
});

type InternshipFormValues = z.infer<typeof internshipSchema>;

function InternshipFields({
  onSubmit,
}: {
  onSubmit: (payload: InternshipCreate) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InternshipFormValues>({
    resolver: zodResolver(internshipSchema),
    defaultValues: {
      company_name: '',
      role: '',
      duration: '',
      stipend: '',
      eligible_departments: '',
      application_deadline: '',
      description: '',
    },
  });

  const handle = handleSubmit(async (values) =>
    onSubmit({
      company_name: values.company_name.trim(),
      role: values.role.trim(),
      duration: orNull(values.duration),
      stipend: orNull(values.stipend),
      eligible_departments: toList(values.eligible_departments),
      application_deadline: orNull(values.application_deadline),
      description: orNull(values.description),
    }),
  );

  return (
    <form
      id={FORM_ID}
      onSubmit={(event) => {
        event.preventDefault();
        void handle();
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <Input
        label="Company"
        placeholder="Zoho"
        error={errors.company_name?.message}
        {...register('company_name')}
      />
      <Input
        label="Role"
        placeholder="Backend Intern"
        error={errors.role?.message}
        {...register('role')}
      />
      <Input label="Duration" placeholder="e.g. 6 months" {...register('duration')} />
      <Input label="Stipend" placeholder="e.g. ₹25,000/month" {...register('stipend')} />
      <Input
        label="Eligible departments"
        placeholder="Comma separated — e.g. CSE, IT"
        {...register('eligible_departments')}
      />
      <Input
        label="Application deadline"
        type="date"
        {...register('application_deadline')}
      />
      <div className="sm:col-span-2">
        <Textarea
          label="Details"
          rows={4}
          placeholder="What the intern will work on, whether it converts to a full-time offer, how to apply."
          {...register('description')}
        />
      </div>
    </form>
  );
}

/* ========================================================================== */
/* Scholarship                                                                */
/* ========================================================================== */

const scholarshipSchema = z.object({
  name: z.string().min(1, 'Scholarship name is required'),
  amount: z.string().optional(),
  eligibility: z.string().optional(),
  last_date: dateField,
  required_documents: z.string().optional(),
  description: z.string().optional(),
});

type ScholarshipFormValues = z.infer<typeof scholarshipSchema>;

function ScholarshipFields({
  onSubmit,
}: {
  onSubmit: (payload: ScholarshipCreate) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ScholarshipFormValues>({
    resolver: zodResolver(scholarshipSchema),
    defaultValues: {
      name: '',
      amount: '',
      eligibility: '',
      last_date: '',
      required_documents: '',
      description: '',
    },
  });

  const handle = handleSubmit(async (values) =>
    onSubmit({
      name: values.name.trim(),
      amount: orNull(values.amount),
      eligibility: orNull(values.eligibility),
      last_date: orNull(values.last_date),
      required_documents: toList(values.required_documents),
      description: orNull(values.description),
    }),
  );

  return (
    <form
      id={FORM_ID}
      onSubmit={(event) => {
        event.preventDefault();
        void handle();
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <div className="sm:col-span-2">
        <Input
          label="Scholarship name"
          placeholder="State Merit Scholarship"
          error={errors.name?.message}
          {...register('name')}
        />
      </div>
      <Input label="Amount" placeholder="e.g. ₹50,000 per year" {...register('amount')} />
      <Input label="Last date" type="date" {...register('last_date')} />
      <div className="sm:col-span-2">
        <Input
          label="Eligibility"
          placeholder="e.g. Family income below ₹8L, CGPA 8.0+"
          {...register('eligibility')}
        />
      </div>
      <div className="sm:col-span-2">
        <Input
          label="Required documents"
          placeholder="Comma separated — e.g. Income certificate, Marksheet, Aadhaar"
          {...register('required_documents')}
        />
      </div>
      <div className="sm:col-span-2">
        <Textarea
          label="Details"
          rows={4}
          placeholder="Where to apply, who to contact, anything students commonly get wrong."
          {...register('description')}
        />
      </div>
    </form>
  );
}

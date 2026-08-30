import { zodResolver } from '@hookform/resolvers/zod';
import { Info, Sparkles } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useGenerateAssignment } from '@/hooks/useAssignments';
import type { AssignmentOut, AssignmentQuestionType, Difficulty } from '@/types/api';
import { cn } from '@/utils/cn';
import {
  ASSIGNMENT_QUESTION_TYPES,
  DIFFICULTY_LABEL,
  assignmentQuestionTypeLabel,
  toOptions,
} from '@/utils/labels';

/*
 * The API applies no bounds to num_questions / marks, so these limits are the
 * frontend's own guard against a request that would take minutes to generate.
 *
 * Number inputs are kept as strings through the form (that is what the DOM
 * gives back) and converted once at submit — this keeps the resolver's input
 * and output types identical, which avoids a well-known RHF/zod generic clash.
 */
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
  subject: z.string().min(1, 'Subject is required — retrieval is scoped by it'),
  topic: z.string().optional(),
  department: z.string().optional(),
  difficulty: z.string().min(1),
  num_questions: wholeNumber(20),
  marks: wholeNumber(100),
});

type FormValues = z.infer<typeof schema>;

const DEFAULTS: FormValues = {
  subject: '',
  topic: '',
  department: '',
  difficulty: 'medium',
  num_questions: '8',
  marks: '20',
};

export interface AssignmentGenerateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerated?: (assignment: AssignmentOut) => void;
  /** Question types selected in the parent, so the choice survives a reopen. */
  questionTypes: AssignmentQuestionType[];
  onQuestionTypesChange: (types: AssignmentQuestionType[]) => void;
}

/**
 * POST /api/v1/assignment/generate — teacher/admin only.
 *
 * Generation is grounded: the backend retrieves indexed material for the subject
 * first and returns 404 if it finds none, so the copy sets that expectation.
 */
export function AssignmentGenerateDialog({
  isOpen,
  onClose,
  onGenerated,
  questionTypes,
  onQuestionTypesChange,
}: AssignmentGenerateDialogProps) {
  const generate = useGenerateAssignment();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULTS,
  });

  useEffect(() => {
    if (isOpen) reset(DEFAULTS);
  }, [isOpen, reset]);

  const toggleType = (type: AssignmentQuestionType) => {
    const next = questionTypes.includes(type)
      ? questionTypes.filter((item) => item !== type)
      : [...questionTypes, type];
    // The backend defaults to short+long when the list is empty; keep at least one
    // so the request is unambiguous.
    if (next.length > 0) onQuestionTypesChange(next);
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      const assignment = await generate.mutateAsync({
        subject: values.subject.trim(),
        topic: values.topic?.trim() || null,
        department: values.department?.trim() || null,
        difficulty: values.difficulty as Difficulty,
        num_questions: Number(values.num_questions),
        marks: Number(values.marks),
        question_types: questionTypes,
      });
      onGenerated?.(assignment);
      onClose();
    } catch {
      // Toast already raised; leave the dialog open so the inputs survive.
    }
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={generate.isPending ? () => undefined : onClose}
      size="lg"
      title="Generate a question paper"
      description="Questions are written strictly from material already indexed for this subject."
      closeOnBackdrop={!generate.isPending}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={generate.isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => void onSubmit()}
            isLoading={generate.isPending}
            loadingText="Writing questions…"
            leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
          >
            Generate
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Subject"
              placeholder="Database Management Systems"
              hint="Must match the subject used when the material was uploaded."
              error={errors.subject?.message}
              {...register('subject')}
            />
          </div>
          <Input
            label="Topic"
            placeholder="Optional — narrows retrieval"
            {...register('topic')}
          />
          <Input label="Department" placeholder="Optional" {...register('department')} />
          <Select
            label="Difficulty"
            options={toOptions(DIFFICULTY_LABEL)}
            {...register('difficulty')}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Questions"
              type="number"
              min={1}
              max={20}
              error={errors.num_questions?.message}
              {...register('num_questions')}
            />
            <Input
              label="Total marks"
              type="number"
              min={1}
              max={100}
              error={errors.marks?.message}
              {...register('marks')}
            />
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 block text-[13px] font-medium text-ink-muted">
            Question types
          </legend>
          <div className="flex flex-wrap gap-2">
            {ASSIGNMENT_QUESTION_TYPES.map((type) => {
              const isSelected = questionTypes.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleType(type)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors',
                    isSelected
                      ? 'border-brand-400/60 bg-brand-500/[0.1] text-brand-600 dark:text-brand-300'
                      : 'border-line bg-elevated/50 text-ink-muted hover:border-brand-400/40 hover:text-ink',
                  )}
                >
                  {assignmentQuestionTypeLabel(type)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
          <p className="text-[12.5px] leading-relaxed text-ink-muted">
            If nothing is indexed for this subject the server returns a 404 asking
            you to upload notes or a syllabus first — it will not invent content
            from general knowledge.
          </p>
        </div>
      </div>
    </Modal>
  );
}

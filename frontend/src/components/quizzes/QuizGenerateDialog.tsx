import { zodResolver } from '@hookform/resolvers/zod';
import { Info, Sparkles } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useGenerateQuiz } from '@/hooks/useQuizzes';
import type { Difficulty, QuizOut } from '@/types/api';
import { DIFFICULTY_LABEL, toOptions } from '@/utils/labels';

/* Kept as strings through the form and converted at submit — see the note in
   AssignmentGenerateDialog for why. */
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
  num_questions: wholeNumber(25),
  marks: wholeNumber(100),
});

type FormValues = z.infer<typeof schema>;

const DEFAULTS: FormValues = {
  subject: '',
  topic: '',
  department: '',
  difficulty: 'medium',
  num_questions: '10',
  marks: '10',
};

export interface QuizGenerateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerated?: (quiz: QuizOut) => void;
}

/**
 * POST /api/v1/quiz/generate — teacher/admin only.
 *
 * Like the assignment generator, this is grounded: no indexed material for the
 * subject means a 404 rather than questions invented from general knowledge.
 */
export function QuizGenerateDialog({
  isOpen,
  onClose,
  onGenerated,
}: QuizGenerateDialogProps) {
  const generate = useGenerateQuiz();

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

  const onSubmit = handleSubmit(async (values) => {
    try {
      const quiz = await generate.mutateAsync({
        subject: values.subject.trim(),
        topic: values.topic?.trim() || null,
        department: values.department?.trim() || null,
        difficulty: values.difficulty as Difficulty,
        num_questions: Number(values.num_questions),
        marks: Number(values.marks),
      });
      onGenerated?.(quiz);
      onClose();
    } catch {
      // Toast already raised; keep the inputs.
    }
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={generate.isPending ? () => undefined : onClose}
      size="lg"
      title="Generate a quiz"
      description="Multiple-choice questions written strictly from indexed course material."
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
              placeholder="Operating Systems"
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
              max={25}
              error={errors.num_questions?.message}
              {...register('num_questions')}
            />
            <Input
              label="Total marks"
              type="number"
              min={1}
              max={100}
              hint="Split equally."
              error={errors.marks?.message}
              {...register('marks')}
            />
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
          <p className="text-[12.5px] leading-relaxed text-ink-muted">
            Only students can attempt a quiz — the attempt endpoint is
            student-only, so staff previews show the answer key instead.
          </p>
        </div>
      </div>
    </Modal>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import {
  generateQuiz,
  getQuiz,
  listQuizzes,
  submitAttempt,
} from '@/services/quiz.service';
import type {
  QuizAnswerMap,
  QuizAttemptResult,
  QuizGenerateRequest,
  QuizOut,
} from '@/types/api';

export function useQuizzes(subject?: string) {
  const trimmed = subject?.trim() || undefined;

  return useQuery({
    queryKey: qk.quiz.list(trimmed),
    queryFn: () => listQuizzes(trimmed),
  });
}

export function useQuiz(quizId: string | undefined) {
  return useQuery({
    queryKey: qk.quiz.detail(quizId ?? 'none'),
    queryFn: () => getQuiz(quizId as string),
    enabled: Boolean(quizId),
  });
}

/**
 * Teacher/admin only. Generation runs the LLM over retrieved course material,
 * so it is slow by design — the caller shows a progress panel rather than a
 * spinner in a button.
 */
export function useGenerateQuiz() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<QuizOut, unknown, QuizGenerateRequest>({
    mutationFn: (payload) => generateQuiz(payload),
    onSuccess: (quiz) => {
      // Seed the detail cache so navigating straight to it needs no round-trip.
      queryClient.setQueryData(qk.quiz.detail(quiz.id), quiz);
      void queryClient.invalidateQueries({ queryKey: qk.quiz.all });
      toast.success('Quiz generated', {
        description: `${quiz.questions.length} questions from ${quiz.subject}.`,
      });
    },
    onError: (error) => toast.fromError(error, "Couldn't generate the quiz"),
  });
}

/**
 * Student role only (403 for staff). The server returns totals; the
 * per-question breakdown on the result screen is derived locally from
 * `correct_index`, which QuizOut already exposes.
 */
export function useSubmitQuizAttempt(quizId: string | undefined) {
  const toast = useToast();

  return useMutation<QuizAttemptResult, unknown, QuizAnswerMap>({
    mutationFn: (answers) => submitAttempt(quizId as string, answers),
    onError: (error) => toast.fromError(error, "Couldn't submit your answers"),
  });
}

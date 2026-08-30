/** Quiz — backend/app/api/quiz.py */
import { cleanParams, get, post } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type {
  QuizAnswerMap,
  QuizAttemptResult,
  QuizGenerateRequest,
  QuizOut,
} from '@/types/api';

/** Teacher/admin only — generates questions from the RAG knowledge base. */
export async function generateQuiz(
  payload: QuizGenerateRequest,
): Promise<QuizOut> {
  return post<QuizOut>(endpoints.quiz.generate, {
    subject: payload.subject,
    topic: payload.topic ?? null,
    department: payload.department ?? null,
    difficulty: payload.difficulty ?? 'medium',
    num_questions: payload.num_questions ?? 10,
    marks: payload.marks ?? 10,
  });
}

export async function listQuizzes(subject?: string): Promise<QuizOut[]> {
  return get<QuizOut[]>(endpoints.quiz.list, {
    params: cleanParams({ subject }),
  });
}

export async function getQuiz(quizId: string): Promise<QuizOut> {
  return get<QuizOut>(endpoints.quiz.detail(quizId));
}

/**
 * Student role only. `answers` is keyed by question index -> chosen option
 * index; unanswered questions are simply omitted.
 *
 * The server returns totals only. Because `correct_index` is included in
 * QuizOut, the per-question breakdown shown on the result screen is derived
 * locally from the same quiz payload rather than from a second request.
 */
export async function submitAttempt(
  quizId: string,
  answers: QuizAnswerMap,
): Promise<QuizAttemptResult> {
  return post<QuizAttemptResult>(endpoints.quiz.attempt(quizId), { answers });
}

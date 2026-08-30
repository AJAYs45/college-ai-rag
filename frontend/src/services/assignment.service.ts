/**
 * Assignment — backend/app/api/assignment.py
 *
 * Scope note: an "assignment" here is an AI-generated question paper
 * (title, subject, difficulty, questions[], total_marks). The backend has no
 * concept of deadlines, submission, per-student status or grading, and exposes
 * no submit/upload route — so the UI presents these as question papers.
 */
import { cleanParams, get, post } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type { AssignmentGenerateRequest, AssignmentOut } from '@/types/api';

/** Teacher/admin only. */
export async function generateAssignment(
  payload: AssignmentGenerateRequest,
): Promise<AssignmentOut> {
  return post<AssignmentOut>(endpoints.assignment.generate, {
    subject: payload.subject,
    topic: payload.topic ?? null,
    department: payload.department ?? null,
    difficulty: payload.difficulty ?? 'medium',
    num_questions: payload.num_questions ?? 8,
    marks: payload.marks ?? 20,
    question_types: payload.question_types ?? ['short_answer', 'long_answer'],
  });
}

export async function listAssignments(
  subject?: string,
): Promise<AssignmentOut[]> {
  return get<AssignmentOut[]>(endpoints.assignment.list, {
    params: cleanParams({ subject }),
  });
}

export async function getAssignment(
  assignmentId: string,
): Promise<AssignmentOut> {
  return get<AssignmentOut>(endpoints.assignment.detail(assignmentId));
}

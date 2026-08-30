/**
 * Lectures — backend/app/api/lectures.py
 *
 * Scope note: a "lecture" is an uploaded audio/video recording that is
 * transcribed, chunked and embedded, making it answerable through chat. There
 * are no timetable fields (no teacher, time, room or schedule status) and
 * **no list endpoint** — only upload, fetch-by-id and notes generation.
 * Because of that, the Lectures page tracks the IDs it has seen locally and
 * cross-references the document library for indexed lecture material.
 */
import { get, post, toFormData } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type {
  LectureOut,
  LectureUploadPayload,
  NotesRequest,
  NotesResponse,
} from '@/types/api';

/** Teacher/admin only. Runs speech-to-text server-side, so this can be slow. */
export async function uploadLecture(
  payload: LectureUploadPayload,
  onProgress?: (percent: number) => void,
): Promise<LectureOut> {
  const form = toFormData({
    file: payload.file,
    title: payload.title,
    department: payload.department,
    subject: payload.subject,
    language_hint: payload.language_hint ?? 'auto',
  });

  return post<LectureOut>(endpoints.lectures.upload, form, {
    // Transcription happens inside the request, so allow far longer than usual
    timeout: 10 * 60_000,
    onUploadProgress: (event) => {
      if (!onProgress) return;
      const total = event.total ?? 0;
      onProgress(total > 0 ? Math.round((event.loaded / total) * 100) : 0);
    },
  });
}

/** Teacher/admin only (the backend gates this route with CAN_UPLOAD). */
export async function getLecture(lectureId: string): Promise<LectureOut> {
  return get<LectureOut>(endpoints.lectures.detail(lectureId));
}

/** Any signed-in role. Generates notes from the stored transcript via the LLM. */
export async function generateNotes(
  lectureId: string,
  payload: NotesRequest,
): Promise<NotesResponse> {
  return post<NotesResponse>(endpoints.lectures.notes(lectureId), {
    style: payload.style,
    language: payload.language ?? 'en',
  }, { timeout: 120_000 });
}

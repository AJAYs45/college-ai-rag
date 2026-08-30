/** Documents / AI knowledge base — backend/app/api/documents.py + notices.py */
import { cleanParams, del, get, post, toFormData } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type {
  DocumentListParams,
  DocumentOut,
  DocumentUploadPayload,
  DocumentUploadResponse,
} from '@/types/api';

/**
 * Teacher/admin only (403 otherwise). Every uploaded file is chunked and
 * embedded, so an indexed document immediately becomes answerable by the chat
 * assistant — `chunks_created` reports how many vectors were written.
 */
export async function uploadDocument(
  payload: DocumentUploadPayload,
  onProgress?: (percent: number) => void,
): Promise<DocumentUploadResponse> {
  const form = toFormData({
    file: payload.file,
    title: payload.title,
    document_type: payload.document_type,
    access_level: payload.access_level ?? 'student',
    department: payload.department,
    subject: payload.subject,
    semester: payload.semester,
    academic_year: payload.academic_year,
  });

  return post<DocumentUploadResponse>(endpoints.documents.upload, form, {
    onUploadProgress: (event) => {
      if (!onProgress) return;
      // `total` is absent on some proxies; fall back to an indeterminate 0
      const total = event.total ?? 0;
      onProgress(total > 0 ? Math.round((event.loaded / total) * 100) : 0);
    },
  });
}

/** The backend additionally filters by the caller's role via access_level. */
export async function listDocuments(
  params: DocumentListParams = {},
): Promise<DocumentOut[]> {
  return get<DocumentOut[]>(endpoints.documents.list, {
    params: cleanParams({ ...params }),
  });
}

/** Teacher/admin only; teachers may delete only their own uploads. 204 body. */
export async function deleteDocument(documentId: string): Promise<void> {
  await del<void>(endpoints.documents.remove(documentId));
}

/**
 * Chronological notices. Same rows as `listDocuments` filtered to
 * document_type=notice, exposed as its own endpoint for the dashboard feed.
 */
export async function listNotices(limit = 20): Promise<DocumentOut[]> {
  return get<DocumentOut[]>(endpoints.notices.list, {
    params: cleanParams({ limit }),
  });
}

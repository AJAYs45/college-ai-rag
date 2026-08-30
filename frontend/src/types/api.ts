/**
 * TypeScript mirrors of the backend's Pydantic schemas.
 *
 * Every type here was transcribed from `backend/app/schemas/*.py` and
 * `backend/app/models/*.py`. Field names, optionality and enum *values* match
 * the wire format exactly — do not "tidy" them.
 *
 * Conventions:
 *  - Python `uuid.UUID`     -> string
 *  - Python `datetime`      -> string (ISO 8601, as serialised by FastAPI)
 *  - Python `X | None`      -> `X | null` (FastAPI sends JSON null, not undefined)
 */

/* ==========================================================================
   Enums — values must match the Python `str, enum.Enum` values verbatim
   ========================================================================== */

export const UserRole = {
  STUDENT: 'student',
  TEACHER: 'teacher',
  ADMIN: 'admin',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const DocumentType = {
  NOTICE: 'notice',
  LECTURE_NOTES: 'lecture_notes',
  SYLLABUS: 'syllabus',
  QUESTION_PAPER: 'question_paper',
  LAB_MANUAL: 'lab_manual',
  PLACEMENT: 'placement',
  SCHOLARSHIP: 'scholarship',
  HOSTEL: 'hostel',
  ADMISSION: 'admission',
  POLICY: 'policy',
  OTHER: 'other',
} as const;
export type DocumentType = (typeof DocumentType)[keyof typeof DocumentType];

export const AccessLevel = {
  PUBLIC: 'public',
  STUDENT: 'student',
  TEACHER: 'teacher',
  ADMIN: 'admin',
} as const;
export type AccessLevel = (typeof AccessLevel)[keyof typeof AccessLevel];

export const GrievanceCategory = {
  ACADEMIC: 'academic',
  HOSTEL: 'hostel',
  LIBRARY: 'library',
  EXAM: 'exam',
  FEES: 'fees',
  INFRASTRUCTURE: 'infrastructure',
  FACULTY: 'faculty',
  TRANSPORT: 'transport',
  OTHER: 'other',
} as const;
export type GrievanceCategory =
  (typeof GrievanceCategory)[keyof typeof GrievanceCategory];

/** Backend lifecycle. NOTE: there is no "processing" state — the spec's
 *  Submitted -> Under Review -> Processing -> Resolved maps onto these four. */
export const GrievanceStatus = {
  SUBMITTED: 'submitted',
  ASSIGNED: 'assigned',
  UNDER_REVIEW: 'under_review',
  RESOLVED: 'resolved',
} as const;
export type GrievanceStatus =
  (typeof GrievanceStatus)[keyof typeof GrievanceStatus];

export const GrievancePriority = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
} as const;
export type GrievancePriority =
  (typeof GrievancePriority)[keyof typeof GrievancePriority];

export const HostelCategory = {
  RULES: 'rules',
  FEES: 'fees',
  TIMINGS: 'timings',
  MESS: 'mess',
  WARDEN: 'warden',
  FACILITIES: 'facilities',
} as const;
export type HostelCategory =
  (typeof HostelCategory)[keyof typeof HostelCategory];

/** Free-form `str` on the backend, not an enum. Kept as a union for ergonomics
 *  plus a string fallback so an unexpected value can never break rendering. */
export type Difficulty = 'easy' | 'medium' | 'hard';

/** Free-form `str` on the backend: "processing" | "indexed" | "failed". */
export type IngestStatus = 'processing' | 'indexed' | 'failed' | (string & {});

/** Notes styles accepted by POST /lectures/{id}/notes */
export type NotesStyle = 'short' | 'detailed' | 'exam' | 'easy';

/** Language hints understood by the RAG pipeline. */
export type LanguageHint = 'auto' | 'en' | 'hi' | 'mr';

/* ==========================================================================
   Auth — backend/app/schemas/auth.py
   ========================================================================== */

export interface UserOut {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  department: string | null;
  semester: string | null;
}

export interface Token {
  access_token: string;
  token_type: string;
  user: UserOut;
}

/** JSON body for POST /api/v1/auth/register */
export interface UserRegisterPayload {
  email: string;
  /** Backend enforces min_length=8 */
  password: string;
  full_name: string;
  role: UserRole;
  department?: string | null;
  semester?: string | null;
}

/**
 * POST /api/v1/auth/login uses FastAPI's OAuth2PasswordRequestForm, so it is
 * sent as `application/x-www-form-urlencoded` with a `username` field that
 * actually carries the user's email. See services/auth.service.ts.
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/* ==========================================================================
   Chat / RAG — backend/app/schemas/chat.py
   ========================================================================== */

export interface SourceRef {
  document_id: string;
  title: string;
  chunk_index: number;
  score: number;
}

export interface ChatRequest {
  query: string;
  session_id?: string | null;
  department?: string | null;
  subject?: string | null;
  document_type?: string | null;
  language?: LanguageHint | null;
}

export interface ChatResponse {
  answer: string;
  /** false when the retriever found nothing relevant in the knowledge base */
  grounded: boolean;
  sources: SourceRef[];
  session_id: string;
}

export interface ChatHistoryItem {
  id: string;
  query: string;
  answer: string;
  /** Raw JSON column; shape follows SourceRef but is typed loosely by the API */
  sources: SourceRef[] | null;
  created_at: string;
}

/* ==========================================================================
   Documents — backend/app/schemas/document.py
   ========================================================================== */

export interface DocumentOut {
  id: string;
  title: string;
  department: string | null;
  subject: string | null;
  semester: string | null;
  academic_year: string | null;
  document_type: DocumentType;
  access_level: AccessLevel;
  /** original filename */
  source: string | null;
  status: IngestStatus;
  created_at: string;
}

export interface DocumentUploadResponse {
  document: DocumentOut;
  chunks_created: number;
}

/** Multipart form fields for POST /api/v1/documents/upload */
export interface DocumentUploadPayload {
  file: File;
  title: string;
  document_type: DocumentType;
  access_level?: AccessLevel;
  department?: string | null;
  subject?: string | null;
  semester?: string | null;
  academic_year?: string | null;
}

export interface DocumentListParams {
  department?: string;
  subject?: string;
  document_type?: DocumentType;
}

/* ==========================================================================
   Quiz — backend/app/schemas/quiz.py
   ========================================================================== */

export interface QuizGenerateRequest {
  subject: string;
  topic?: string | null;
  department?: string | null;
  difficulty?: Difficulty;
  num_questions?: number;
  marks?: number;
}

export interface QuizQuestionOut {
  question: string;
  options: string[];
  /** Exposed by the API, which is what lets us grade + explain client-side */
  correct_index: number;
  explanation: string;
}

export interface QuizOut {
  id: string;
  title: string;
  subject: string;
  topic: string | null;
  department: string | null;
  difficulty: Difficulty | (string & {});
  total_marks: number;
  questions: QuizQuestionOut[];
  created_at: string;
}

/** `{ [questionIndex]: selectedOptionIndex }` */
export type QuizAnswerMap = Record<number, number>;

export interface QuizAttemptRequest {
  answers: QuizAnswerMap;
}

export interface QuizAttemptResult {
  score: number;
  total_marks: number;
  correct_count: number;
  total_questions: number;
}

/* ==========================================================================
   Assignment — backend/app/schemas/assignment.py
   ========================================================================== */

export type AssignmentQuestionType =
  | 'short_answer'
  | 'long_answer'
  | 'programming'
  | 'case_study';

export interface AssignmentGenerateRequest {
  subject: string;
  topic?: string | null;
  department?: string | null;
  difficulty?: Difficulty;
  num_questions?: number;
  marks?: number;
  question_types?: AssignmentQuestionType[];
}

export interface AssignmentQuestionOut {
  type: AssignmentQuestionType | (string & {});
  question: string;
  marks: number;
}

export interface AssignmentOut {
  id: string;
  title: string;
  subject: string;
  topic: string | null;
  department: string | null;
  difficulty: Difficulty | (string & {});
  total_marks: number;
  questions: AssignmentQuestionOut[];
  created_at: string;
}

/* ==========================================================================
   Viva — backend/app/schemas/viva.py
   ========================================================================== */

export interface VivaGenerateRequest {
  department: string;
  subject: string;
  lab?: string | null;
  experiment: string;
  num_questions?: number;
}

export interface VivaQuestionOut {
  question: string;
  answer: string;
  common_mistake: string | null;
}

export interface VivaSetOut {
  id: string;
  department: string;
  subject: string;
  lab: string | null;
  experiment: string;
  questions: VivaQuestionOut[];
  grounded: boolean;
  created_at: string;
}

/* ==========================================================================
   Lectures — backend/app/schemas/lecture.py
   ========================================================================== */

export interface LectureOut {
  id: string;
  title: string;
  department: string | null;
  subject: string | null;
  status: IngestStatus;
  created_at: string;
}

export interface LectureUploadPayload {
  file: File;
  title: string;
  department?: string | null;
  subject?: string | null;
  language_hint?: LanguageHint | null;
}

export interface NotesRequest {
  style: NotesStyle;
  language?: string | null;
}

export interface NotesResponse {
  lecture_id: string;
  style: string;
  notes: string;
}

/* ==========================================================================
   Placement / Internship / Scholarship — backend/app/schemas/placement.py
   ========================================================================== */

export interface PlacementCreate {
  company_name: string;
  job_role: string;
  eligible_departments?: string[] | null;
  min_cgpa?: string | null;
  package?: string | null;
  description?: string | null;
  application_deadline?: string | null;
}

export interface PlacementOut extends PlacementCreate {
  id: string;
  created_at: string;
}

export interface InternshipCreate {
  company_name: string;
  role: string;
  eligible_departments?: string[] | null;
  duration?: string | null;
  stipend?: string | null;
  description?: string | null;
  application_deadline?: string | null;
}

export interface InternshipOut extends InternshipCreate {
  id: string;
  created_at: string;
}

export interface ScholarshipCreate {
  name: string;
  eligibility?: string | null;
  amount?: string | null;
  last_date?: string | null;
  required_documents?: string[] | null;
  description?: string | null;
}

export interface ScholarshipOut extends ScholarshipCreate {
  id: string;
  created_at: string;
}

/* ==========================================================================
   Hostel — backend/app/schemas/hostel.py
   ========================================================================== */

export interface HostelInfoCreate {
  category: HostelCategory;
  title: string;
  content: string;
}

export interface HostelInfoOut {
  id: string;
  category: HostelCategory;
  title: string;
  content: string;
  created_at: string;
}

/* ==========================================================================
   Grievances — backend/app/schemas/grievance.py
   ========================================================================== */

export interface GrievanceCreate {
  category: GrievanceCategory;
  subject: string;
  description: string;
  priority?: GrievancePriority;
}

export interface GrievanceOut {
  id: string;
  /** Human-friendly code shown to the student, e.g. GRV-2026-0451 */
  reference_code: string;
  category: GrievanceCategory;
  subject: string;
  description: string;
  priority: GrievancePriority;
  /** Auto-assigned from the backend's ROUTING_MAP, e.g. "Warden", "HOD" */
  routed_to: string;
  status: GrievanceStatus;
  resolution_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface GrievanceStatusUpdate {
  status: GrievanceStatus;
  resolution_note?: string | null;
}

/* ==========================================================================
   Notifications — backend/app/schemas/notification.py
   ========================================================================== */

export interface NotificationOut {
  id: string;
  title: string;
  body: string;
  category: string | null;
  is_read: boolean;
  created_at: string;
}

/* ==========================================================================
   Analytics — backend/app/schemas/analytics.py  (ADMIN ONLY)
   These are RAG *usage* analytics, not academic performance metrics.
   ========================================================================== */

export interface TopicCount {
  topic: string;
  count: number;
  percentage: number;
}

/** Loosely typed as list[dict] on the backend; these are the keys it fills. */
export interface ActiveUserRow {
  user_id?: string;
  email?: string;
  query_count?: number;
  [key: string]: unknown;
}

export interface RetrievedDocumentRow {
  document_id?: string;
  title?: string;
  retrieval_count?: number;
  [key: string]: unknown;
}

export interface AnalyticsDashboard {
  total_queries: number;
  unanswered_queries: number;
  unanswered_rate: number;
  top_topics: TopicCount[];
  most_active_users: ActiveUserRow[];
  most_retrieved_documents: RetrievedDocumentRow[];
}

/* ==========================================================================
   Voice — backend/app/api/voice.py
   The endpoint has no response_model; it returns the RAG result dict plus
   `transcribed_query` and, when requested, `audio_response_path`.
   ========================================================================== */

export interface VoiceQueryPayload {
  audio: Blob;
  session_id?: string | null;
  language?: LanguageHint | null;
  respond_with_audio?: boolean;
}

export interface VoiceQueryResponse extends ChatResponse {
  transcribed_query: string;
  /** Server-side path; pass its basename to GET /voice/audio/{filename} */
  audio_response_path?: string | null;
}

/* ==========================================================================
   Shared API error shape
   ========================================================================== */

/** FastAPI's HTTPException body */
export interface ApiErrorDetail {
  detail?: string | ValidationErrorItem[];
}

/** One entry of a 422 response's `detail` array */
export interface ValidationErrorItem {
  loc: (string | number)[];
  msg: string;
  type: string;
}

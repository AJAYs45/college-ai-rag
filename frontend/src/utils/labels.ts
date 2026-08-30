/**
 * Display labels and badge tones for the backend's enum values.
 *
 * Kept in one place so a status reads identically on the dashboard, in a table
 * and inside a detail page — and so the raw snake_case values never leak into
 * the UI. Every key here mirrors an enum in backend/app/models.
 */
import type { BadgeTone } from '@/components/ui/Badge';
import type {
  AccessLevel,
  AssignmentQuestionType,
  Difficulty,
  DocumentType,
  GrievanceCategory,
  GrievancePriority,
  GrievanceStatus,
  HostelCategory,
  IngestStatus,
  LanguageHint,
  NotesStyle,
  UserRole,
} from '@/types/api';
import { humanize } from '@/utils/format';

export const DOCUMENT_TYPE_LABEL: Record<DocumentType, string> = {
  notice: 'Notice',
  lecture_notes: 'Lecture notes',
  syllabus: 'Syllabus',
  question_paper: 'Question paper',
  lab_manual: 'Lab manual',
  placement: 'Placement',
  scholarship: 'Scholarship',
  hostel: 'Hostel',
  admission: 'Admission',
  policy: 'Policy',
  other: 'Other',
};

export const ACCESS_LEVEL_LABEL: Record<AccessLevel, string> = {
  public: 'Public',
  student: 'Students',
  teacher: 'Teachers',
  admin: 'Admins only',
};

/*
 * `IngestStatus` is a free-form string on the backend, so this is a lookup with
 * a humanised fallback rather than an exhaustive Record — an unexpected value
 * must still render.
 */
const INGEST_STATUS_LABELS: Record<string, string> = {
  pending: 'Queued',
  processing: 'Indexing',
  // Lectures pass through this one on their way to `indexed`.
  transcribed: 'Transcribed',
  indexed: 'Indexed',
  failed: 'Failed',
};

const INGEST_STATUS_TONES: Record<string, BadgeTone> = {
  pending: 'neutral',
  processing: 'warning',
  transcribed: 'brand',
  indexed: 'success',
  failed: 'danger',
};

export function ingestStatusLabel(status: IngestStatus): string {
  return INGEST_STATUS_LABELS[status] ?? humanize(status);
}

export function ingestStatusTone(status: IngestStatus): BadgeTone {
  return INGEST_STATUS_TONES[status] ?? 'neutral';
}

export const GRIEVANCE_CATEGORY_LABEL: Record<GrievanceCategory, string> = {
  academic: 'Academic',
  hostel: 'Hostel',
  library: 'Library',
  exam: 'Examination',
  fees: 'Fees',
  infrastructure: 'Infrastructure',
  faculty: 'Faculty',
  transport: 'Transport',
  other: 'Other',
};

export const GRIEVANCE_STATUS_LABEL: Record<GrievanceStatus, string> = {
  submitted: 'Submitted',
  assigned: 'Assigned',
  under_review: 'Under review',
  resolved: 'Resolved',
};

export const GRIEVANCE_STATUS_TONE: Record<GrievanceStatus, BadgeTone> = {
  submitted: 'neutral',
  assigned: 'brand',
  under_review: 'warning',
  resolved: 'success',
};

/** Ordered for the progress tracker on the grievance detail page. */
export const GRIEVANCE_STATUS_ORDER: GrievanceStatus[] = [
  'submitted',
  'assigned',
  'under_review',
  'resolved',
];

export const PRIORITY_LABEL: Record<GrievancePriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const PRIORITY_TONE: Record<GrievancePriority, BadgeTone> = {
  low: 'neutral',
  medium: 'warning',
  high: 'danger',
};

export const HOSTEL_CATEGORY_LABEL: Record<HostelCategory, string> = {
  rules: 'Rules',
  fees: 'Fees',
  timings: 'Timings',
  mess: 'Mess',
  warden: 'Warden',
  facilities: 'Facilities',
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export const DIFFICULTY_TONE: Record<Difficulty, BadgeTone> = {
  easy: 'success',
  medium: 'warning',
  hard: 'danger',
};

/*
 * `difficulty` is a plain string on the wire (the backend never constrains it to
 * the three known values), so lookups go through these guards.
 */
export function difficultyLabel(value: string): string {
  return value in DIFFICULTY_LABEL ? DIFFICULTY_LABEL[value as Difficulty] : humanize(value);
}

export function difficultyTone(value: string): BadgeTone {
  return value in DIFFICULTY_TONE ? DIFFICULTY_TONE[value as Difficulty] : 'neutral';
}

/*
 * Question types accepted by POST /api/v1/assignment/generate. The backend
 * stores whatever the model echoes back, so this is a lookup with a humanised
 * fallback rather than an exhaustive Record.
 */
const ASSIGNMENT_QUESTION_TYPE_LABELS: Record<string, string> = {
  short_answer: 'Short answer',
  long_answer: 'Long answer',
  programming: 'Programming',
  case_study: 'Case study',
};

export const ASSIGNMENT_QUESTION_TYPES: AssignmentQuestionType[] = [
  'short_answer',
  'long_answer',
  'programming',
  'case_study',
];

export function assignmentQuestionTypeLabel(type: string): string {
  return ASSIGNMENT_QUESTION_TYPE_LABELS[type] ?? humanize(type);
}

/** Styles accepted by POST /api/v1/lectures/{id}/notes */
export const NOTES_STYLE_LABEL: Record<NotesStyle, string> = {
  short: 'Short summary',
  detailed: 'Detailed notes',
  exam: 'Exam focused',
  easy: 'Simple language',
};

export const LANGUAGE_LABEL: Record<LanguageHint, string> = {
  auto: 'Auto-detect',
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  mr: 'मराठी (Marathi)',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  student: 'Student',
  teacher: 'Teacher',
  admin: 'Administrator',
};

export const ROLE_TONE: Record<UserRole, BadgeTone> = {
  student: 'brand',
  teacher: 'accent',
  admin: 'warning',
};

/** Turns a label map into `<Select>` options, preserving declaration order. */
export function toOptions<T extends string>(
  labels: Record<T, string>,
): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));
}

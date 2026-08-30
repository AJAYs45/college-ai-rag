/**
 * Formatting helpers.
 *
 * Written by hand rather than pulling in a date library, since the needs here
 * are small and this keeps the dependency surface honest.
 *
 * Important: FastAPI serialises `datetime.utcnow()` columns without a timezone
 * suffix (e.g. "2026-08-30T09:15:00"), which JavaScript would otherwise parse
 * as *local* time. `parseApiDate` appends 'Z' when no offset is present so
 * timestamps don't drift by the viewer's UTC offset.
 */

export function parseApiDate(value: string | null | undefined): Date | null {
  if (!value) return null;

  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value);
  const normalized = hasZone ? value : `${value}Z`;
  const date = new Date(normalized);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  },
): string {
  const date = parseApiDate(value);
  return date ? date.toLocaleDateString(undefined, options) : '—';
}

export function formatTime(value: string | null | undefined): string {
  const date = parseApiDate(value);
  return date
    ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : '—';
}

export function formatDateTime(value: string | null | undefined): string {
  const date = parseApiDate(value);
  if (!date) return '—';
  return `${formatDate(value)} · ${formatTime(value)}`;
}

const RELATIVE_STEPS: [limitSeconds: number, divisor: number, unit: Intl.RelativeTimeFormatUnit][] =
  [
    [60, 1, 'second'],
    [3_600, 60, 'minute'],
    [86_400, 3_600, 'hour'],
    [604_800, 86_400, 'day'],
    [2_629_800, 604_800, 'week'],
    [31_557_600, 2_629_800, 'month'],
    [Number.POSITIVE_INFINITY, 31_557_600, 'year'],
  ];

/** "3 minutes ago", "in 2 days". */
export function formatRelative(value: string | null | undefined): string {
  const date = parseApiDate(value);
  if (!date) return '—';

  const deltaSeconds = (date.getTime() - Date.now()) / 1000;
  const magnitude = Math.abs(deltaSeconds);

  if (magnitude < 45) return 'just now';

  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  for (const [limit, divisor, unit] of RELATIVE_STEPS) {
    if (magnitude < limit) {
      return formatter.format(Math.round(deltaSeconds / divisor), unit);
    }
  }
  return formatDate(value);
}

/** Days until a deadline. Negative means it has passed. Null if no date. */
export function daysUntil(value: string | null | undefined): number | null {
  const date = parseApiDate(value);
  if (!date) return null;
  return Math.ceil((date.getTime() - Date.now()) / 86_400_000);
}

export function isPast(value: string | null | undefined): boolean {
  const date = parseApiDate(value);
  return date !== null && date.getTime() < Date.now();
}

/* ------------------------------- strings -------------------------------- */

/** "lecture_notes" -> "Lecture Notes"; "under_review" -> "Under Review". */
export function humanize(value: string | null | undefined): string {
  if (!value) return '—';
  return value
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function initials(fullName: string | null | undefined): string {
  if (!fullName) return '?';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function truncate(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength - 1)}…`;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

export function formatPercent(value: number, fractionDigits = 0): string {
  return `${value.toFixed(fractionDigits)}%`;
}

/** Greeting used on the dashboard hero. */
export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** First name only, for a friendlier greeting. */
export function firstName(fullName: string | null | undefined): string {
  if (!fullName) return 'there';
  return fullName.trim().split(/\s+/)[0] || 'there';
}

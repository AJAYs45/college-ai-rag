/**
 * Every backend route in one place, so no URL string is ever written inline.
 * Mirrors the FastAPI routers under backend/app/api/.
 *
 * All paths already include the /api/v1 prefix that the routers declare, and
 * are appended to VITE_API_BASE_URL by the axios client.
 */

const V1 = '/api/v1';

export const endpoints = {
  health: '/health',

  auth: {
    register: `${V1}/auth/register`,
    login: `${V1}/auth/login`,
    me: `${V1}/auth/me`,
  },

  chat: {
    send: `${V1}/chat`,
    history: `${V1}/chat/history`,
  },

  documents: {
    upload: `${V1}/documents/upload`,
    list: `${V1}/documents`,
    remove: (documentId: string) => `${V1}/documents/${documentId}`,
  },

  notices: {
    list: `${V1}/notices`,
  },

  quiz: {
    generate: `${V1}/quiz/generate`,
    list: `${V1}/quiz`,
    detail: (quizId: string) => `${V1}/quiz/${quizId}`,
    attempt: (quizId: string) => `${V1}/quiz/${quizId}/attempt`,
  },

  assignment: {
    generate: `${V1}/assignment/generate`,
    list: `${V1}/assignment`,
    detail: (assignmentId: string) => `${V1}/assignment/${assignmentId}`,
  },

  viva: {
    generate: `${V1}/viva/generate`,
    detail: (vivaSetId: string) => `${V1}/viva/${vivaSetId}`,
  },

  lectures: {
    upload: `${V1}/lectures/upload`,
    detail: (lectureId: string) => `${V1}/lectures/${lectureId}`,
    notes: (lectureId: string) => `${V1}/lectures/${lectureId}/notes`,
  },

  placements: {
    list: `${V1}/placements`,
    create: `${V1}/placements`,
  },

  internships: {
    list: `${V1}/internships`,
    create: `${V1}/internships`,
  },

  scholarships: {
    list: `${V1}/scholarships`,
    create: `${V1}/scholarships`,
  },

  hostel: {
    list: `${V1}/hostel`,
    create: `${V1}/hostel`,
  },

  grievances: {
    create: `${V1}/grievances`,
    list: `${V1}/grievances`,
    detail: (grievanceId: string) => `${V1}/grievances/${grievanceId}`,
    updateStatus: (grievanceId: string) =>
      `${V1}/grievances/${grievanceId}/status`,
  },

  notifications: {
    list: `${V1}/notifications`,
    markRead: (notificationId: string) =>
      `${V1}/notifications/${notificationId}/read`,
  },

  analytics: {
    dashboard: `${V1}/analytics/dashboard`,
  },

  voice: {
    query: `${V1}/voice/query`,
    audio: (filename: string) => `${V1}/voice/audio/${filename}`,
  },
} as const;

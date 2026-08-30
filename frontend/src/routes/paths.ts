/** Single source of truth for route strings — never hard-code a path. */
export const paths = {
  login: '/login',
  register: '/register',

  dashboard: '/',
  assistant: '/assistant',

  lectures: '/lectures',
  lectureDetail: (id = ':lectureId') => `/lectures/${id}`,

  assignments: '/assignments',
  assignmentDetail: (id = ':assignmentId') => `/assignments/${id}`,

  quizzes: '/quizzes',
  quizDetail: (id = ':quizId') => `/quizzes/${id}`,

  viva: '/viva',
  vivaDetail: (id = ':vivaSetId') => `/viva/${id}`,

  placements: '/placements',
  hostel: '/hostel',

  grievances: '/grievances',
  grievanceDetail: (id = ':grievanceId') => `/grievances/${id}`,

  documents: '/documents',
  analytics: '/analytics',
  notifications: '/notifications',
  profile: '/profile',

  notFound: '*',
} as const;

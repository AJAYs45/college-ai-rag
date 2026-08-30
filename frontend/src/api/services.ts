import api from './client';

// चॅट API साठी फंक्शन
export const sendChatMessage = async (queryText: string) => {
  const response = await api.post('/chat', {
    query: queryText,
    session_id: "frontend-session-01",
    department: "Computer Science Engineering",
    subject: "General",
    document_type: "notice",
    language: "auto"
  });
  return response.data;
};
/**
 * Local storage persistence for Eco-Nexa AI Chatbot conversation history.
 * Stores ONLY real user prompts and actual backend AI replies (never fake analytics).
 */

export const CHAT_STORAGE_KEY = 'econexa_ai_chat_sessions_v1';

export const SUGGESTED_QUESTIONS = [
  "How was this month's electricity usage?",
  'Which department consumes the most water?',
  'Which department generates the most waste?',
  'How can we improve campus sustainability?',
];

export function createChatSession(title = 'New conversation') {
  const now = new Date().toISOString();
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function deriveSessionTitle(text) {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (!clean) return 'New conversation';
  return clean.length > 38 ? `${clean.slice(0, 38)}…` : clean;
}

export function loadChatSessions() {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) {
      const initial = createChatSession();
      return [initial];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createChatSession()];
    }
    const valid = parsed.filter(
      (s) => s && typeof s.id === 'string' && Array.isArray(s.messages)
    );
    return valid.length > 0 ? valid : [createChatSession()];
  } catch {
    return [createChatSession()];
  }
}

export function saveChatSessions(sessions) {
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function formatChatTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

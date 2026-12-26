import { useRef, useEffect } from 'react';
import { Bot, MessageSquare, Send, Sparkles, User } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { primaryBtnClass } from '../ui/EmptyState.jsx';
import { EngineBadge } from './AiShared.jsx';

const QUICK_PROMPTS = [
  "How was this month's electricity usage?",
  'Which department uses the most water?',
  'How can we improve campus sustainability?',
];

export function AiChatbotPanel({ messages = [], input, onInputChange, onSend, sending }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  return (
    <Card className="p-0 overflow-hidden flex flex-col h-[560px] max-w-4xl mx-auto">
      <div className="px-5 py-4 border-b border-[#EDF1EF] flex flex-wrap items-center justify-between gap-2 bg-[#F8FAF9]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#1B4332] text-[#D8F3DC] flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#12211B]">Eco-Nexa AI Chatbot</h3>
            <p className="text-[11.5px] text-[#61736B]">
              Live endpoint: <code className="font-mono">POST /api/ai/chat</code>
            </p>
          </div>
        </div>
        <Badge tone="emerald" dot>Backend Linked</Badge>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF9F0] border border-[#D8F3DC] text-[#1B4332] flex items-center justify-center mb-3">
              <MessageSquare className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-bold text-[#12211B]">Ask Eco-Nexa AI a question</p>
            <p className="text-xs text-[#61736B] mt-1 max-w-md">
              Every reply comes strictly from the backend AI service using live campus metrics — zero invented replies. Pick a prompt below or type your own.
            </p>
          </div>
        )}

        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role !== 'user' && (
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  m.isError ? 'bg-rose-100 text-rose-700' : 'bg-[#EEF9F0] text-[#1B4332]'
                }`}
              >
                <Bot className="w-4 h-4" aria-hidden="true" />
              </div>
            )}
            <div className="max-w-[82%] space-y-1">
              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#1B4332] text-white rounded-br-sm'
                    : m.isError
                    ? 'bg-rose-50/70 text-rose-800 border border-rose-200 rounded-bl-sm'
                    : 'bg-[#F5F7F6] text-[#12211B] border border-[#E3E8E5] rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
              </div>
              {m.source && (
                <div className="pl-1">
                  <EngineBadge source={m.source} />
                </div>
              )}
            </div>
            {m.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center shrink-0">
                <User className="w-4 h-4" aria-hidden="true" />
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex gap-3 items-center text-xs text-[#61736B]">
            <div className="w-8 h-8 rounded-full bg-[#EEF9F0] text-[#1B4332] flex items-center justify-center">
              <Sparkles className="w-4 h-4 animate-pulse" aria-hidden="true" />
            </div>
            Waiting for backend AI reply...
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="px-5 py-2.5 border-t border-[#EDF1EF] bg-[#FAFBFB] flex gap-2 overflow-x-auto">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={sending}
            onClick={() => onSend?.(q)}
            className="shrink-0 px-3 py-1.5 rounded-full border border-[#D4DDD8] bg-white text-[11.5px] font-medium text-[#2E4038] hover:border-[#2D6A4F] hover:bg-[#EEF9F0] transition-colors disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend?.();
        }}
        className="p-4 border-t border-[#E3E8E5] bg-white flex items-center gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => onInputChange?.(e.target.value)}
          placeholder="Ask about electricity usage, water consumption, or sustainability..."
          aria-label="Ask AI Chatbot"
          className="flex-1 min-w-0 rounded-xl border border-[#D4DDD8] px-4 py-2.5 text-sm text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25 focus:border-[#2D6A4F]"
        />
        <button type="submit" disabled={sending || !input.trim()} className={primaryBtnClass}>
          <Send className="w-4 h-4" aria-hidden="true" />
          Send
        </button>
      </form>
    </Card>
  );
}

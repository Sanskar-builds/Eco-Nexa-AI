import { useRef, useEffect, useState } from 'react';
import {
  Bot,
  MessageSquare,
  MessageSquarePlus,
  Send,
  User,
  Copy,
  Check,
  Trash2,
  Eraser,
  PanelLeftOpen,
  X,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { SUGGESTED_QUESTIONS, formatChatTime } from '../../lib/aiChatStorage.js';
import { Card } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { primaryBtnClass } from '../ui/EmptyState.jsx';
import { EngineBadge } from './AiShared.jsx';
import { cn } from '../../lib/utils.js';

function TypingIndicator() {
  return (
    <div className="flex gap-3 items-start" role="status" aria-live="polite">
      <div className="w-8 h-8 rounded-full bg-[#211A35] border border-[#2E1F4D] text-[#7C3AED] flex items-center justify-center shrink-0">
        <Bot className="w-4 h-4" aria-hidden="true" />
      </div>
      <div className="rounded-2xl rounded-bl-sm bg-[#0B0B14] border border-[#29293E] px-4 py-3 flex items-center gap-2">
        <span className="inline-flex items-center gap-1" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-[#7C3AED] animate-bounce [animation-delay:0ms]" />
          <span className="w-2 h-2 rounded-full bg-[#7C3AED] animate-bounce [animation-delay:150ms]" />
          <span className="w-2 h-2 rounded-full bg-[#7C3AED] animate-bounce [animation-delay:300ms]" />
        </span>
        <span className="text-xs text-[#94A3B8] font-medium">
          Waiting for backend AI...
        </span>
      </div>
    </div>
  );
}

export function AiChatbotPanel({
  sessions = [],
  activeSession,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onClearSession,
  input,
  onInputChange,
  onSend,
  onRetry,
  sending = false,
}) {
  const endRef = useRef(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const messages = activeSession?.messages || [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending, activeSession?.id]);

  async function handleCopy(msgId, text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-secure or restricted contexts
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(el);
      }
    }
    setCopiedId(msgId);
    setTimeout(() => setCopiedId((prev) => (prev === msgId ? null : prev)), 1800);
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="p-3.5 border-b border-[#25253A] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            onNewSession?.();
            setSidebarOpen(false);
          }}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7C3AED] hover:bg-[#5B21B6] text-white px-3 py-2 text-xs font-bold transition-colors"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
          New Conversation
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close chat history"
          className="lg:hidden p-1.5 rounded-lg text-[#94A3B8] hover:bg-[#211A35]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-3 pt-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#94A3B8]">
        Chat History ({sessions.length})
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
        {sessions.map((s) => {
          const isActive = s.id === activeSession?.id;
          return (
            <div
              key={s.id}
              className={cn(
                'group flex items-center gap-1.5 rounded-xl px-2.5 py-2 transition-colors border',
                isActive
                  ? 'bg-[#211A35] border-[#A78BFA] text-[#7C3AED]'
                  : 'border-transparent text-[#94A3B8] hover:bg-[#0B0B14]'
              )}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectSession?.(s.id);
                  setSidebarOpen(false);
                }}
                className="flex-1 min-w-0 text-left flex items-start gap-2"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-75" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{s.title}</p>
                  <p className="text-[10px] text-[#94A3B8] tabular-nums">
                    {s.messages.length} msg{s.messages.length === 1 ? '' : 's'} · {formatChatTime(s.updatedAt)}
                  </p>
                </div>
              </button>
              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession?.(s.id);
                  }}
                  aria-label={`Delete conversation ${s.title}`}
                  title="Delete conversation"
                  className="p-1 rounded-lg text-[#64748B] hover:text-rose-700 hover:bg-rose-50 opacity-70 group-hover:opacity-100 transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t border-[#25253A] text-[10.5px] text-[#94A3B8] leading-snug">
        Saved locally in browser. Replies come strictly from <code className="font-mono">POST /api/ai/chat</code>.
      </div>
    </div>
  );

  return (
    <Card className="p-0 overflow-hidden relative flex h-[640px] max-w-6xl mx-auto">
      {/* Desktop Chat History Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-[#29293E] bg-[#151525] flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Chat History Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Dismiss chat history backdrop"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-[#0B0B14]/50 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-white border-r border-[#29293E] shadow-2xl flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Chat Window */}
      <div className="flex-1 min-w-0 flex flex-col bg-white">
        {/* Chat Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#25253A] flex flex-wrap items-center justify-between gap-2 bg-[#151525]">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open chat history"
              className="lg:hidden p-2 rounded-xl border border-[#34344A] bg-white text-[#7C3AED] hover:bg-[#211A35]"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-[#7C3AED] text-[#2E1F4D] flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#F8FAFC] truncate">
                {activeSession?.title || 'Eco-Nexa AI Assistant'}
              </h3>
              <p className="text-[11px] text-[#94A3B8] truncate">
                Live API: <code className="font-mono">POST /api/ai/chat</code> · No fake analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge tone="emerald" dot className="hidden sm:inline-flex">
              Backend Linked
            </Badge>
            <button
              type="button"
              onClick={onClearSession}
              disabled={messages.length === 0 || sending}
              title="Clear current conversation"
              className="inline-flex items-center gap-1 rounded-xl border border-[#34344A] bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 disabled:opacity-45 px-2.5 py-1.5 text-xs font-semibold text-[#94A3B8] transition-colors"
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.length === 0 && !sending && (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 py-6">
              <div className="w-12 h-12 rounded-2xl bg-[#211A35] border border-[#2E1F4D] text-[#7C3AED] flex items-center justify-center mb-3">
                <MessageSquare className="w-6 h-6" aria-hidden="true" />
              </div>
              <h4 className="text-sm font-bold text-[#F8FAFC]">
                Start a conversation with Eco-Nexa AI
              </h4>
              <p className="text-xs text-[#94A3B8] mt-1 max-w-md leading-relaxed">
                Ask about campus electricity, water, waste, or sustainability actions. Every answer is returned directly by the backend AI service — no fabricated metrics.
              </p>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xl">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={sending}
                    onClick={() => onSend?.(q)}
                    className="text-left rounded-xl border border-[#34344A] bg-[#151525] hover:bg-[#211A35] hover:border-[#7C3AED] px-3.5 py-2.5 text-xs font-medium text-[#F8FAFC] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => {
            const isUser = m.role === 'user';
            const isCopied = copiedId === m.id;
            return (
              <div
                key={m.id}
                className={cn('flex gap-2.5 sm:gap-3', isUser ? 'justify-end' : 'justify-start')}
              >
                {!isUser && (
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                      m.isError
                        ? 'bg-rose-50/70 text-rose-700 border border-rose-200'
                        : 'bg-[#211A35] text-[#7C3AED] border border-[#2E1F4D]'
                    )}
                  >
                    {m.isError ? (
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Bot className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>
                )}

                <div className={cn('max-w-[85%] sm:max-w-[78%] space-y-1', isUser && 'flex flex-col items-end')}>
                  <div
                    className={cn(
                      'rounded-2xl px-4 py-3 text-sm leading-relaxed',
                      isUser
                        ? 'bg-[#7C3AED] text-white rounded-br-sm'
                        : m.isError
                        ? 'bg-rose-50/70 text-rose-800 border border-rose-200 rounded-bl-sm'
                        : 'bg-[#0B0B14] text-[#F8FAFC] border border-[#29293E] rounded-bl-sm'
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  </div>

                  {/* Meta bar: Timestamp, Engine Badge, Copy, Retry */}
                  <div className="flex flex-wrap items-center gap-2 px-1">
                    {m.timestamp && (
                      <span className="text-[10px] text-[#94A3B8] tabular-nums">
                        {formatChatTime(m.timestamp)}
                      </span>
                    )}
                    {m.source && <EngineBadge source={m.source} />}
                    {!isUser && !m.isError && (
                      <button
                        type="button"
                        onClick={() => handleCopy(m.id, m.text)}
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold text-[#94A3B8] hover:bg-[#211A35] hover:text-[#7C3AED] transition-colors"
                        aria-label="Copy response"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-[#7C3AED]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                    )}
                    {m.isError && m.retryPrompt && onRetry && (
                      <button
                        type="button"
                        disabled={sending}
                        onClick={() => onRetry(m.retryPrompt)}
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-bold text-rose-700 hover:bg-rose-50/70 transition-colors disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Retry
                      </button>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-full bg-[#7C3AED] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" aria-hidden="true" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && <TypingIndicator />}
          <div ref={endRef} />
        </div>

        {/* Suggested Questions Strip (always accessible after chat begins) */}
        <div className="px-4 py-2 border-t border-[#25253A] bg-[#151525] flex gap-2 overflow-x-auto">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => onSend?.(q)}
              className="shrink-0 px-3 py-1.5 rounded-full border border-[#34344A] bg-white text-[11px] font-medium text-[#CBD5E1] hover:border-[#7C3AED] hover:bg-[#211A35] transition-colors disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSend?.();
          }}
          className="p-3.5 sm:p-4 border-t border-[#29293E] bg-white flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            disabled={sending}
            onChange={(e) => onInputChange?.(e.target.value)}
            placeholder="Ask about electricity, water, waste, or sustainability..."
            aria-label="Ask AI Chatbot"
            className="flex-1 min-w-0 rounded-xl border border-[#34344A] px-4 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#7C3AED] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className={primaryBtnClass}
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      </div>
    </Card>
  );
}

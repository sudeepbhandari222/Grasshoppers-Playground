import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { ChatMessage, ReactionEvent } from '../types';

interface ChatPanelProps {
  messages: ChatMessage[];
  reactions: ReactionEvent[];
  onSendMessage: (text: string) => void;
  onSendReaction: (emoji: string) => void;
  placeholder?: string;
}

const REACTION_EMOJIS = ['👏', '😂', '💀', '🔥', '😱', '❤️'];

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  reactions,
  onSendMessage,
  onSendReaction,
  placeholder = 'Type a message...',
}) => {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendMessage(text.trim());
    setText('');
  };

  return (
    <div className="relative flex flex-col h-full bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
      {/* Floating reactions overlay */}
      <div className="pointer-events-none absolute bottom-24 right-4 z-20 flex flex-col items-end gap-1">
        {reactions.map((r) => (
          <div
            key={r.id}
            className="animate-float-up flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-xs shadow-lg"
          >
            <span className="text-base">{r.emoji}</span>
            <span className="text-slate-300 font-medium">{r.senderName}</span>
          </div>
        ))}
      </div>

      {/* Messages list */}
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto px-3 py-2.5 space-y-1.5 text-sm min-h-0"
      >
        {messages.length === 0 && (
          <p className="text-xs text-slate-500 text-center py-4">
            Chat & game updates appear here.
          </p>
        )}
        {messages.map((m) => {
          if (m.type === 'system') {
            return (
              <div key={m.id} className="text-xs text-slate-400 bg-slate-950/60 border border-slate-800/60 rounded-lg px-2.5 py-1.5">
                {m.text}
              </div>
            );
          }
          if (m.type === 'close-guess' || m.type === 'correct-guess') {
            return (
              <div key={m.id} className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5 font-medium">
                {m.text}
              </div>
            );
          }
          return (
            <div key={m.id} className="leading-snug break-words">
              <span className="font-semibold mr-1.5" style={{ color: m.senderColor }}>
                {m.senderName}:
              </span>
              <span className="text-slate-200">{m.text}</span>
            </div>
          );
        })}
      </div>

      {/* Quick Reactions */}
      <div className="flex items-center justify-between gap-1 px-2.5 py-1.5 border-t border-slate-800/80 bg-slate-950/40">
        {REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSendReaction(emoji)}
            className="flex-1 py-1 rounded-lg hover:bg-slate-800 active:scale-90 transition text-base cursor-pointer"
            title={`React ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 p-2 border-t border-slate-800 bg-slate-950/70">
        <input
          type="text"
          maxLength={200}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#39FF14]"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="p-2 rounded-xl bg-[#39FF14] hover:bg-[#52ff33] disabled:opacity-40 text-slate-950 transition cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

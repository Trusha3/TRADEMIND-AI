import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Trash2, Bot } from 'lucide-react';
import { api } from '../api/client';

const SUGGESTED_PROMPTS = [
  'How does TradeMind AI work for beginners?',
  'How do trades and paper trading work?',
  'Analyze BTC market trends.',
  'Compare BTC and ETH.',
  'Explain RSI and MACD.',
  'Explain bullish and bearish patterns.',
  'Evaluate a trading strategy.',
  'Calculate potential risk and reward.',
];

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [aiStatus, setAiStatus] = useState({ mode: 'fallback', model: 'TradeMind Demo Intelligence' });
  const bottomRef = useRef(null);

  const loadData = async () => {
    try {
      const [hist, st] = await Promise.all([api.get('/api/ai/history'), api.get('/api/ai/status')]);
      setMessages(hist);
      setAiStatus(st);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (text) => {
    const trimmed = (text ?? input).trim();
    if (!trimmed || sending) return;
    setInput('');
    const tempUserMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setSending(true);
    try {
      const reply = await api.post('/api/ai/chat', { message: trimmed });
      setMessages((prev) => [...prev, reply]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `Error: ${err.message}`,
          mode: 'error',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    await api.del('/api/ai/history');
    setMessages([]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-sky-400" /> AI Trading Assistant
          </h2>
          <p className="text-sm text-slate-400">
            Natural-language market analysis, indicator education, and risk guidance
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-sky-500/15 text-sky-400 border border-sky-500/30">
            {aiStatus.configured ? `AI: ${aiStatus.model}` : 'Demo Intelligence Mode'}
          </span>
          <button
            onClick={clearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-rose-400 bg-navy-900 border border-slate-800 transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Chat
          </button>
        </div>
      </div>

      {/* Suggested Prompts */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => sendMessage(p)}
            disabled={sending}
            className="px-3 py-1.5 rounded-full text-xs font-medium bg-navy-900/90 hover:bg-sky-500/15 text-slate-300 hover:text-sky-300 border border-slate-800 hover:border-sky-500/40 transition"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Window */}
      <div className="flex-1 glass-card rounded-2xl p-4 sm:p-6 overflow-y-auto space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Bot className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-white">Ask TradeMind AI Anything</h3>
            <p className="text-sm text-slate-400">
              Click a suggested prompt above or ask about live BTC/ETH/SOL trends, RSI & MACD signals,
              trading strategies, or your portfolio risk.
            </p>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                m.role === 'user'
                  ? 'bg-sky-500 text-slate-950 font-medium'
                  : 'bg-navy-950/90 border border-slate-800 text-slate-200'
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="bg-navy-950/90 border border-slate-800 rounded-2xl px-4 py-3 text-sm text-sky-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-bounce [animation-delay:0.15s]" />
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-bounce [animation-delay:0.3s]" />
              <span className="ml-1 text-xs text-slate-400">TradeMind AI is analyzing...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about BTC trends, RSI/MACD, strategy evaluation, or risk/reward..."
          className="flex-1 bg-navy-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-400"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm flex items-center gap-2 transition disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}

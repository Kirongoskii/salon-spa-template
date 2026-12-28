"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, X, MessageCircle } from "lucide-react";
import type { ConciergeAction } from "@/app/api/concierge/route";

interface Msg { role: "user" | "assistant"; content: string; actions?: ConciergeAction[] }

const SUGGESTIONS = ["I'm stressed and need relief", "Bridal prep for my wedding", "Post-flight recovery", "Something for dry hair & scalp", "Membership prices"];

export default function AiConcierge({ open, onClose, onAction }: { open: boolean; onClose: () => void; onAction: (a: ConciergeAction) => void }) {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Karibu to Sora Sanctuary. Tell me what you're looking for and I'll suggest a treatment, give you the price and help you book." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((m) => [...m, { role: "user", content: message }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/concierge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, history }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unavailable");
      setMessages((m) => [...m, { role: "assistant", content: data.reply, actions: data.actions }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "I'm momentarily unavailable. Please WhatsApp us on +254 113 196 070 and our reception will assist you." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`fixed inset-0 z-[70] ${open ? "pointer-events-auto" : "pointer-events-none"}`} aria-hidden={!open}>
      <div onClick={onClose} className={`absolute inset-0 bg-[#3A2430]/55 backdrop-blur-[2px] transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} />
      <aside
        role="dialog"
        aria-label="Ask Sora"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col border-l border-[#FAF1EE]/15 bg-[#3A2430] text-[#FAF1EE] shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-[#FAF1EE]/15 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#E8A9B0]/50">
              <MessageCircle className="h-4 w-4 text-[#E8A9B0]" />
            </span>
            <div>
              <p className="font-serif text-xl leading-none">Ask Sora</p>
              <p className="mt-1 font-mono text-[13px] text-[#FAF1EE]/55 font-medium">Sora Sanctuary, Gigiri</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close concierge" className="flex h-9 w-9 items-center justify-center border border-[#FAF1EE]/20 transition hover:border-[#E8A9B0]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[88%] px-4 py-3 text-[14px] leading-relaxed ${m.role === "user" ? "bg-[#A4505F] text-[#FFF8F5]" : "border border-[#FAF1EE]/12 bg-[#4A3140]"}`}>
                <p className="whitespace-pre-line">{m.content}</p>
                {m.actions && m.actions.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {m.actions.map((a, j) => (
                      <button key={j} onClick={() => onAction(a)} className="border border-[#E8A9B0]/60 px-3 py-1.5 font-mono text-[13px] text-[#FAF1EE] transition hover:bg-[#E8A9B0]/20 font-medium">
                        {a.label} →
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-1.5 px-2">
              {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-[#E8A9B0] animate-breathe" style={{ animationDelay: `${i * 0.2}s` }} />)}
            </div>
          )}
        </div>

        <div className="border-t border-[#FAF1EE]/15 px-5 pb-5 pt-3">
          <div className="scrollbar-none mb-3 flex gap-2 overflow-x-auto">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => send(s)} className="shrink-0 border border-[#FAF1EE]/15 px-3 py-1.5 text-[11px] text-[#FAF1EE]/75 transition hover:border-[#E8A9B0] hover:text-[#FAF1EE]">
                {s}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center border border-[#FAF1EE]/20 bg-[#4A3140] focus-within:border-[#E8A9B0]">
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about rituals, prices, bookings…" className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[14px] text-[#FAF1EE] placeholder:text-[#FAF1EE]/40 focus:outline-none" />
            <button type="submit" aria-label="Send" disabled={loading} className="mr-1.5 flex h-9 w-9 items-center justify-center bg-[#A4505F] text-white transition hover:bg-[#B5626F] disabled:opacity-50">
              <ArrowUp className="h-4 w-4" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}

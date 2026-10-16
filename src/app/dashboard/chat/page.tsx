"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  DnaChatMessage,
  TypingIndicator,
  type ChatMessage,
} from "@/components/dna-chat-message";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { ArrowUp, Dna, RotateCcw, ChevronLeft, Upload } from "lucide-react";

// ── Suggested starter questions ───────────────────────────────
const SUGGESTIONS = [
  "Can I drink milk based on my DNA?",
  "Am I sensitive to caffeine?",
  "What's my risk for vitamin D deficiency?",
  "Which exercise type suits my genetics best?",
  "Are there any medications I should be careful with?",
  "What foods should I eat more of?",
];

type CheckState = "loading" | "no-results" | "ready";

function nanoid() {
  return Math.random().toString(36).slice(2, 10);
}

export default function DnaChatPage() {
  const router = useRouter();

  // ── Gate state — checked BEFORE chat is rendered ──────────
  const [checkState, setCheckState] = useState<CheckState>("loading");

  // ── Chat state — only used once checkState === "ready" ────
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  const [model, setModel] = useState<string>("groq/compound");

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Step 1: verify auth + completed DNA results ───────────
  useEffect(() => {
    const check = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push("/sign-in");
        return;
      }

      if (user.user_metadata?.avatar_url) {
        setUserAvatar(user.user_metadata.avatar_url);
      }

      try {
        const res = await fetch("/api/analyze-dna", { credentials: "include" });

        if (!res.ok) {
          setCheckState("no-results");
          return;
        }

        const data = await res.json();

        // Only allow chat when analysis is fully complete with real results
        if (data.status === "completed" && data.results) {
          setCheckState("ready");
        } else {
          setCheckState("no-results");
        }
      } catch {
        setCheckState("no-results");
      }
    };

    check();
  }, [router]);

  // ── Scroll to bottom on new messages ─────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // ── Auto-resize textarea ──────────────────────────────────
  const resizeTextarea = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 180)}px`;
  };

  // ── Send a message (only reachable when checkState=ready) ─
  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;

      const userMsg: ChatMessage = {
        id: nanoid(),
        role: "user",
        content: trimmed,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      setLoading(true);

      try {
        const history = [...messages, userMsg].map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch("/api/dna-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ messages: history }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error ?? `HTTP ${res.status}`);
        }

        const data = await res.json();
        setModel(data.model ?? "groq/compound");

        setMessages((prev) => [
          ...prev,
          {
            id: nanoid(),
            role: "assistant",
            content: data.reply,
            timestamp: new Date(),
          },
        ]);
      } catch (err: any) {
        setMessages((prev) => [
          ...prev,
          {
            id: nanoid(),
            role: "assistant",
            content: `Something went wrong: ${err.message}. Please try again.`,
            timestamp: new Date(),
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  // ─────────────────────────────────────────────────────────
  // RENDER: Loading
  // ─────────────────────────────────────────────────────────
  if (checkState === "loading") {
    return (
      <div className="flex flex-col h-[calc(100vh-4rem)] items-center justify-center bg-white gap-3">
        <div className="w-10 h-10 rounded-2xl border border-zinc-200 flex items-center justify-center p-2 animate-pulse">
          <Image src="/logo.png" alt="4-DNA" width={28} height={28} className="object-contain" />
        </div>
        <p className="text-sm text-zinc-400">Checking your DNA results…</p>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────
  // RENDER: No results — block chat entirely
  // ─────────────────────────────────────────────────────────
  if (checkState === "no-results") {
    return (
      <div className="flex flex-col h-[calc(100vh-4rem)] items-center justify-center bg-white px-6">
        <div className="flex flex-col items-center gap-5 max-w-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-white border border-zinc-200 shadow-sm flex items-center justify-center p-3">
            <Image src="/logo.png" alt="4-DNA" width={44} height={44} className="object-contain" />
          </div>

          <div>
            <h2 className="text-base font-semibold text-zinc-900">No DNA results yet</h2>
            <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
              The DNA assistant can only answer questions based on your actual
              genetic analysis. Upload your raw DNA file first to unlock the chat.
            </p>
          </div>

          <div className="flex flex-col gap-2 w-full">
            <Button
              className="w-full gap-2"
              onClick={() => router.push("/dashboard")}
            >
              <Upload className="h-4 w-4" />
              Upload DNA file
            </Button>
            <Button
              variant="ghost"
              className="w-full text-zinc-400"
              onClick={() => router.back()}
            >
              Go back
            </Button>
          </div>

          <p className="text-[11px] text-zinc-300">
            Supports 23andMe, AncestryDNA, MyHeritage, and VCF formats
          </p>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────
  // RENDER: Ready — full chat UI
  // ─────────────────────────────────────────────────────────
  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] bg-white">

      {/* ── Top bar ─────────────────────────────────────────── */}
      <header className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-zinc-100">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-zinc-500 hover:text-zinc-900"
            onClick={() => router.back()}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-white border border-zinc-200 flex items-center justify-center p-1 shadow-sm">
              <Image src="/logo.png" alt="4-DNA" width={18} height={18} className="object-contain" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none text-zinc-900">
                DNA Assistant
              </p>
              <p className="text-[10px] text-zinc-400 mt-0.5 leading-none">
                powered by Groq · {model.split("/").pop()}
              </p>
            </div>
          </div>
        </div>

        {!isEmpty && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-zinc-400 hover:text-zinc-700"
            onClick={() => setMessages([])}
            title="Clear conversation"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        )}
      </header>

      {/* ── Message list ────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center gap-6 pb-8 select-none">
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-white border border-zinc-200 shadow-sm flex items-center justify-center p-2.5">
                <Image src="/logo.png" alt="4-DNA" width={40} height={40} className="object-contain" />
              </div>
              <div className="text-center">
                <h2 className="text-base font-semibold text-zinc-900">Chat with your DNA</h2>
                <p className="text-sm text-zinc-400 mt-1 max-w-xs">
                  Ask anything about your genetic results — health, nutrition, fitness, and more.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2 max-w-lg">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  className="px-3 py-1.5 rounded-full text-xs border border-zinc-200 text-zinc-600 bg-white hover:bg-zinc-50 hover:border-zinc-300 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto flex flex-col gap-4">
            {messages.map((msg) => (
              <DnaChatMessage key={msg.id} message={msg} userAvatarUrl={userAvatar} />
            ))}
            {loading && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* ── Input bar ───────────────────────────────────────── */}
      <div className="shrink-0 border-t border-zinc-100 bg-white px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <div
            className={cn(
              "flex items-end gap-2 rounded-2xl border border-zinc-200 bg-white px-3 py-2 shadow-sm",
              "focus-within:border-zinc-400 transition-colors"
            )}
          >
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => { setInput(e.target.value); resizeTextarea(); }}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your DNA results…"
              rows={1}
              className={cn(
                "flex-1 resize-none border-0 bg-transparent p-0 text-sm text-zinc-900",
                "placeholder:text-zinc-400 focus-visible:ring-0 focus-visible:ring-offset-0",
                "min-h-[24px] max-h-[180px] leading-6 outline-none"
              )}
              disabled={loading}
            />
            <Button
              size="icon"
              className={cn(
                "h-7 w-7 rounded-xl shrink-0 mb-0.5 transition-colors",
                input.trim() && !loading
                  ? "bg-zinc-900 hover:bg-zinc-700 text-white"
                  : "bg-zinc-100 text-zinc-400 cursor-not-allowed"
              )}
              disabled={!input.trim() || loading}
              onClick={() => sendMessage(input)}
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </Button>
          </div>
          <p className="text-[10px] text-zinc-400 text-center mt-2">
            For informational purposes only — not medical advice.
          </p>
        </div>
      </div>
    </div>
  );
}

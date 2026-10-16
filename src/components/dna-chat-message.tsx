"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface ChatMessageProps {
  message: ChatMessage;
  userAvatarUrl?: string | null;
}

export function DnaChatMessage({ message, userAvatarUrl }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex items-end gap-2.5",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div className="shrink-0 mb-0.5">
        {isUser ? (
          <div className="w-7 h-7 rounded-full bg-zinc-900 flex items-center justify-center text-white text-xs font-medium select-none">
            {userAvatarUrl ? (
              <Image
                src={userAvatarUrl}
                alt="You"
                width={28}
                height={28}
                className="rounded-full object-cover"
              />
            ) : (
              "U"
            )}
          </div>
        ) : (
          <div className="w-7 h-7 rounded-full bg-white border border-zinc-200 flex items-center justify-center p-1 shadow-sm">
            <Image
              src="/logo.png"
              alt="4-DNA"
              width={18}
              height={18}
              className="object-contain"
            />
          </div>
        )}
      </div>

      {/* Bubble */}
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isUser
            ? "bg-zinc-900 text-white rounded-br-sm"
            : "bg-zinc-50 border border-zinc-100 text-zinc-800 rounded-bl-sm"
        )}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        <span
          className={cn(
            "block mt-1 text-[10px] text-right",
            isUser ? "text-zinc-400" : "text-zinc-400"
          )}
        >
          {message.timestamp.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>
    </div>
  );
}

// ── Typing indicator ──────────────────────────────────────────
export function TypingIndicator() {
  return (
    <div className="flex items-end gap-2.5">
      <div className="w-7 h-7 rounded-full bg-white border border-zinc-200 flex items-center justify-center p-1 shadow-sm shrink-0">
        <Image
          src="/logo.png"
          alt="4-DNA"
          width={18}
          height={18}
          className="object-contain"
        />
      </div>
      <div className="bg-zinc-50 border border-zinc-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:0ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:150ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:300ms]" />
      </div>
    </div>
  );
}

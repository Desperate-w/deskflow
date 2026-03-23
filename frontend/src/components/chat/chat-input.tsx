"use client";

import { useState, useRef, useCallback } from "react";
import { SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ChatInputProps {
  onSend: (content: string) => void;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
}

const DEFAULT_MAX_LENGTH = 1000;
const MIN_ROWS = 1;
const MAX_ROWS = 4;

export function ChatInput({
  onSend,
  disabled = false,
  placeholder = "输入消息...",
  maxLength = DEFAULT_MAX_LENGTH,
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = e.target.value.slice(0, maxLength);
      setValue(newValue);

      const textarea = textareaRef.current;
      if (textarea) {
        textarea.style.height = "auto";
        const lineHeight = 24;
        const rows = Math.min(
          Math.max(MIN_ROWS, Math.ceil(textarea.scrollHeight / lineHeight)),
          MAX_ROWS
        );
        textarea.style.height = `${rows * lineHeight}px`;
      }
    },
    [maxLength]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        const trimmed = value.trim();
        if (trimmed && !disabled) {
          onSend(trimmed);
          setValue("");
          if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
          }
        }
      }
    },
    [value, disabled, onSend]
  );

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (trimmed && !disabled) {
      onSend(trimmed);
      setValue("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  }, [value, disabled, onSend]);

  const isNearLimit = value.length >= maxLength * 0.9;
  const isEmpty = !value.trim();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2 items-end border rounded-lg bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          maxLength={maxLength}
          rows={MIN_ROWS}
          className="flex-1 min-h-[24px] max-h-[96px] resize-none border-0 bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={disabled || isEmpty}
          className="shrink-0 p-2 rounded-r-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground transition-colors"
        >
          <SendHorizontal className="h-5 w-5" />
        </button>
      </div>
      <div
        className={cn(
          "text-xs text-right text-muted-foreground",
          isNearLimit && "text-destructive"
        )}
      >
        {value.length}/{maxLength}
      </div>
    </div>
  );
}

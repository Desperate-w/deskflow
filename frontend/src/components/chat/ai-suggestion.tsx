"use client";

import { Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AiSuggestionProps {
  content: string;
  citations?: { document_name: string }[];
  onAccept: () => void;
  onEdit: () => void;
  loading?: boolean;
}

export function AiSuggestion({
  content,
  citations,
  onAccept,
  onEdit,
  loading = false,
}: AiSuggestionProps) {
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
      <div className="flex items-center gap-2 mb-2">
        <Lightbulb className="h-4 w-4 text-blue-600 shrink-0" />
        <span className="text-sm font-medium text-blue-900">AI建议回复</span>
      </div>
      <p className="text-sm text-foreground mb-3 whitespace-pre-wrap break-words">
        {content}
      </p>
      {citations && citations.length > 0 && (
        <div className="mb-3 pt-2 border-t border-blue-200/50">
          <span className="text-xs font-medium text-blue-800">引用来源</span>
          <ul className="mt-1 space-y-0.5 text-xs text-blue-700">
            {citations.map((c, i) => (
              <li key={i}>{c.document_name}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onAccept}
          disabled={loading}
          className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          采纳
        </button>
        <button
          type="button"
          onClick={onEdit}
          disabled={loading}
          className="px-3 py-1.5 text-sm font-medium rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          编辑后发送
        </button>
      </div>
    </div>
  );
}

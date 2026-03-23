"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { Bot, Loader2, MessageSquare, Wifi, WifiOff } from "lucide-react";
import { ChatBubble } from "@/components/chat/chat-bubble";
import { ChatInput } from "@/components/chat/chat-input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { WS_BASE_URL } from "@/lib/constants";

interface Message {
  id: string;
  senderType: "visitor" | "ai" | "system";
  content: string;
  timestamp: string;
  citations?: { document_name: string; score: number }[];
  confidence?: number;
}

interface AgentInfo {
  name?: string;
  welcome_message?: string;
}

type ConnectionStatus = "connecting" | "connected" | "disconnected";

export default function ChatPage() {
  const { agentId } = useParams<{ agentId: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [agentInfo, setAgentInfo] = useState<AgentInfo>({});
  const [streamingContent, setStreamingContent] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const reconnectRef = useRef(0);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    });
  }, []);

  const addMessage = useCallback((msg: Message) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  const connect = useCallback(() => {
    if (!agentId) return;

    const sessionId = sessionStorage.getItem(`flowdesk_session_${agentId}`) || "";
    const params = sessionId ? `?session_id=${sessionId}` : "";
    const ws = new WebSocket(`${WS_BASE_URL}/ws/visitor/${agentId}${params}`);
    wsRef.current = ws;
    setStatus("connecting");

    ws.onopen = () => {
      reconnectRef.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case "connected":
            setStatus("connected");
            if (data.session_id) {
              sessionStorage.setItem(`flowdesk_session_${agentId}`, data.session_id);
            }
            if (data.agent) {
              setAgentInfo({
                name: data.agent.name,
                welcome_message: data.agent.welcome_message,
              });
              if (data.agent.welcome_message) {
                addMessage({
                  id: `welcome-${Date.now()}`,
                  senderType: "ai",
                  content: data.agent.welcome_message,
                  timestamp: new Date().toISOString(),
                });
              }
            }
            break;

          case "ai_token":
            setIsAiTyping(true);
            setStreamingContent((prev) => prev + data.token);
            break;

          case "ai_complete":
            setIsAiTyping(false);
            setStreamingContent("");
            addMessage({
              id: data.message_id || `ai-${Date.now()}`,
              senderType: "ai",
              content: data.content,
              timestamp: new Date().toISOString(),
              citations: data.citations,
              confidence: data.confidence,
            });
            break;

          case "operator_message":
            addMessage({
              id: `op-${Date.now()}`,
              senderType: "ai",
              content: data.content,
              timestamp: new Date().toISOString(),
            });
            break;

          case "status_change":
            addMessage({
              id: `sys-${Date.now()}`,
              senderType: "system",
              content: data.message || `状态变更: ${data.status}`,
              timestamp: new Date().toISOString(),
            });
            break;

          case "pong":
            break;

          case "error":
            addMessage({
              id: `err-${Date.now()}`,
              senderType: "system",
              content: data.message || "发生错误",
              timestamp: new Date().toISOString(),
            });
            break;
        }
      } catch {
        // ignore
      }
    };

    ws.onclose = () => {
      setStatus("disconnected");
      if (reconnectRef.current < 5) {
        const delay = Math.min(1000 * Math.pow(2, reconnectRef.current), 15000);
        reconnectRef.current++;
        setTimeout(connect, delay);
      }
    };

    ws.onerror = () => ws.close();
  }, [agentId, addMessage]);

  useEffect(() => {
    connect();
    const pingInterval = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "ping" }));
      }
    }, 30000);
    return () => {
      clearInterval(pingInterval);
      reconnectRef.current = 999;
      wsRef.current?.close();
    };
  }, [connect]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent, scrollToBottom]);

  const handleSend = useCallback(
    (content: string) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

      wsRef.current.send(JSON.stringify({ type: "visitor_message", content }));

      addMessage({
        id: `v-${Date.now()}`,
        senderType: "visitor",
        content,
        timestamp: new Date().toISOString(),
      });
    },
    [addMessage]
  );

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="shrink-0 border-b bg-card px-4 py-3 flex items-center gap-3 shadow-sm">
        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10">
          <Bot className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-semibold truncate">
            {agentInfo.name || "FlowDesk AI"}
          </h1>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {status === "connected" ? (
              <>
                <Wifi className="h-3 w-3 text-emerald-500" />
                <span className="text-emerald-600">在线</span>
              </>
            ) : status === "connecting" ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>连接中...</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3 text-destructive" />
                <span className="text-destructive">已断开</span>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Messages */}
      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-4 p-4 max-w-2xl mx-auto w-full">
          {messages.length === 0 && status === "connected" && !agentInfo.welcome_message && (
            <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground">
              <MessageSquare className="h-12 w-12 mb-4 opacity-30" />
              <p className="text-sm">发送一条消息开始对话</p>
            </div>
          )}

          {messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              senderType={msg.senderType}
              content={msg.content}
              timestamp={msg.timestamp}
              citations={msg.citations}
              confidence={msg.confidence}
            />
          ))}

          {/* Streaming AI response */}
          {isAiTyping && streamingContent && (
            <ChatBubble
              senderType="ai"
              content={streamingContent}
              timestamp={new Date().toISOString()}
            />
          )}

          {/* Typing indicator */}
          {isAiTyping && !streamingContent && (
            <div className="self-start flex items-center gap-2 px-4 py-3 bg-muted rounded-2xl rounded-bl-md">
              <Bot className="h-4 w-4 text-muted-foreground" />
              <div className="flex gap-1">
                <span className="h-2 w-2 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:0ms]" />
                <span className="h-2 w-2 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:150ms]" />
                <span className="h-2 w-2 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          )}

          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="shrink-0 border-t bg-card p-4">
        <div className="max-w-2xl mx-auto">
          <ChatInput
            onSend={handleSend}
            disabled={status !== "connected"}
            placeholder={
              status !== "connected" ? "正在连接..." : "输入消息，按 Enter 发送..."
            }
          />
        </div>
      </div>
    </div>
  );
}

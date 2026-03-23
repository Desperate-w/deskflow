"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Bot, Loader2, RotateCcw, Wifi, WifiOff, Trash2 } from "lucide-react";
import { ChatBubble } from "@/components/chat/chat-bubble";
import { ChatInput } from "@/components/chat/chat-input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WS_BASE_URL } from "@/lib/constants";

interface Message {
  id: string;
  senderType: "visitor" | "ai" | "system";
  content: string;
  timestamp: string;
  citations?: { document_name: string; score: number }[];
  confidence?: number;
}

type ConnectionStatus = "idle" | "connecting" | "connected" | "disconnected";

interface AgentTestChatProps {
  agentId: string;
  agentName: string;
}

export function AgentTestChat({ agentId, agentName }: AgentTestChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [streamingContent, setStreamingContent] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    });
  }, []);

  const addMessage = useCallback((msg: Message) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  const connect = useCallback(() => {
    wsRef.current?.close();
    setStatus("connecting");
    setMessages([]);
    setStreamingContent("");
    setIsAiTyping(false);

    const ws = new WebSocket(`${WS_BASE_URL}/ws/visitor/${agentId}`);
    wsRef.current = ws;

    ws.onopen = () => {};

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        switch (data.type) {
          case "connected":
            setStatus("connected");
            if (data.agent?.welcome_message) {
              addMessage({
                id: `welcome-${Date.now()}`,
                senderType: "ai",
                content: data.agent.welcome_message,
                timestamp: new Date().toISOString(),
              });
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
          case "status_change":
            addMessage({
              id: `sys-${Date.now()}`,
              senderType: "system",
              content: data.message || `状态变更: ${data.status}`,
              timestamp: new Date().toISOString(),
            });
            break;
          case "error":
            addMessage({
              id: `err-${Date.now()}`,
              senderType: "system",
              content: data.message || "发生错误",
              timestamp: new Date().toISOString(),
            });
            break;
          case "pong":
            break;
        }
      } catch {
        // ignore
      }
    };

    ws.onclose = () => {
      if (status !== "idle") setStatus("disconnected");
    };

    ws.onerror = () => ws.close();
  }, [agentId, addMessage, status]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "ping" }));
      }
    }, 30000);
    return () => {
      clearInterval(interval);
      wsRef.current?.close();
    };
  }, []);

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

  const handleClear = useCallback(() => {
    wsRef.current?.close();
    setMessages([]);
    setStreamingContent("");
    setIsAiTyping(false);
    setStatus("idle");
  }, []);

  if (status === "idle") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            对话测试
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Bot className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">测试「{agentName}」</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-sm">
              以访客身份与此 Agent 进行实时对话，验证 Prompt 配置、回复质量和转人工逻辑
            </p>
            <Button onClick={connect} size="lg">
              开始对话
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col" style={{ height: "calc(100vh - 200px)" }}>
      <CardHeader className="shrink-0 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-5 w-5" />
            对话测试 — {agentName}
            {status === "connected" ? (
              <span className="flex items-center gap-1 text-xs font-normal text-emerald-600">
                <Wifi className="h-3 w-3" /> 已连接
              </span>
            ) : status === "connecting" ? (
              <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> 连接中
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs font-normal text-destructive">
                <WifiOff className="h-3 w-3" /> 已断开
              </span>
            )}
          </CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={connect} title="重新连接">
              <RotateCcw className="h-4 w-4 mr-1" />
              重连
            </Button>
            <Button variant="outline" size="sm" onClick={handleClear} title="清空对话">
              <Trash2 className="h-4 w-4 mr-1" />
              结束
            </Button>
          </div>
        </div>
      </CardHeader>

      <ScrollArea className="flex-1 border-t border-b">
        <div className="flex flex-col gap-4 p-4">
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

          {isAiTyping && streamingContent && (
            <ChatBubble
              senderType="ai"
              content={streamingContent}
              timestamp={new Date().toISOString()}
            />
          )}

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

      <div className="shrink-0 p-4">
        <ChatInput
          onSend={handleSend}
          disabled={status !== "connected"}
          placeholder={
            status !== "connected" ? "正在连接..." : "输入消息测试 Agent 回复..."
          }
        />
      </div>
    </Card>
  );
}

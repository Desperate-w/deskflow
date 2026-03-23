"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { createOperatorSocket } from "@/lib/socket";
import { useWebSocket } from "@/hooks/use-websocket";
import { ConversationList } from "@/features/workspace/conversation-list";
import { ChatWindow } from "@/features/workspace/chat-window";
import { AuxiliaryPanel } from "@/features/workspace/auxiliary-panel";
import { Headphones, MessageSquare } from "lucide-react";

export default function WorkspacePage() {
  const { token } = useAuth();
  const { selectedConversationId, activeTab, selectConversation, setTab } =
    useWorkspaceStore();

  const wsClient = useMemo(() => {
    if (token) return createOperatorSocket(token);
    return null;
  }, [token]);

  const { send } = useWebSocket(wsClient);

  const handleSendMessage = (conversationId: string, content: string) => {
    send({
      type: "operator_message",
      conversation_id: conversationId,
      content,
    });
  };

  const handleAcceptSuggestion = (content: string) => {
    if (selectedConversationId) {
      handleSendMessage(selectedConversationId, content);
    }
  };

  return (
    <div className="flex h-full">
      {/* Left: Conversation List */}
      <div className="w-[320px] shrink-0">
        <ConversationList
          selectedId={selectedConversationId}
          onSelect={selectConversation}
          activeTab={activeTab}
          onTabChange={setTab}
        />
      </div>

      {/* Center: Chat Window */}
      <div className="flex-1 border-r">
        {selectedConversationId ? (
          <ChatWindow
            conversationId={selectedConversationId}
            onSendOperatorMessage={handleSendMessage}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <Headphones className="h-12 w-12 mb-4" />
            <p className="text-lg font-medium">客服工作台</p>
            <p className="text-sm mt-1">选择左侧对话开始处理</p>
          </div>
        )}
      </div>

      {/* Right: Auxiliary Panel */}
      <div className="w-[320px] shrink-0">
        {selectedConversationId ? (
          <AuxiliaryPanel
            conversationId={selectedConversationId}
            onAcceptSuggestion={handleAcceptSuggestion}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <MessageSquare className="h-8 w-8 mb-2" />
            <p className="text-sm">选择对话查看详情</p>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { create } from "zustand";

type TabType = "pending" | "active" | "closed";

interface WorkspaceState {
  selectedConversationId: string | null;
  activeTab: TabType;
  selectConversation: (id: string | null) => void;
  setTab: (tab: TabType) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  selectedConversationId: null,
  activeTab: "pending",
  selectConversation: (id) => set({ selectedConversationId: id }),
  setTab: (tab) => set({ activeTab: tab }),
}));

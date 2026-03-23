export interface User {
  id: string;
  email: string;
  role: "admin" | "operator";
  name: string;
  created_at: string;
}

export interface Agent {
  id: string;
  name: string;
  status: "active" | "inactive";
  welcome_message: string | null;
  system_prompt?: string | null;
  model_provider: string;
  temperature: number;
  handoff_threshold: number;
  conversation_count: number;
  knowledge_bases?: KnowledgeBaseSummary[];
  created_at: string;
  updated_at?: string;
}

export interface KnowledgeBaseSummary {
  id: string;
  name: string;
  document_count: number;
}

export interface KnowledgeBase {
  id: string;
  name: string;
  description: string | null;
  agent_id: string;
  document_count?: number;
  documents?: Document[];
  created_at: string;
  updated_at?: string;
}

export interface Document {
  id: string;
  filename: string;
  file_type: string;
  file_size: number;
  status: "uploading" | "processing" | "ready" | "failed";
  chunk_count: number;
  created_at: string;
}

export interface Conversation {
  id: string;
  agent_id: string;
  agent_name?: string;
  visitor_id?: string;
  status: "ai_processing" | "pending_human" | "human_processing" | "closed";
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_type: "visitor" | "ai" | "operator" | "system";
  content: string;
  citations?: Record<string, unknown> | null;
  confidence?: number | null;
  is_suggestion: boolean;
  created_at: string;
}

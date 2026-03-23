export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface SingleResponse<T> {
  data: T;
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: import("./models").User;
}

export interface AgentCreateInput {
  name: string;
  welcome_message: string;
  system_prompt?: string;
  model_provider?: string;
  temperature?: number;
  handoff_threshold?: number;
}

export interface AgentUpdateInput {
  name?: string;
  welcome_message?: string;
  system_prompt?: string;
  model_provider?: string;
  temperature?: number;
  handoff_threshold?: number;
  status?: string;
}

export interface KBCreateInput {
  name: string;
  description?: string;
  agent_id: string;
}

export interface VisitorCreateInput {
  agent_id: string;
  session_id?: string;
  metadata?: Record<string, string>;
}

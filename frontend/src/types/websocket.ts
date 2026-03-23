export type WSVisitorEvent =
  | { type: "visitor_message"; content: string }
  | { type: "ping" };

export type WSVisitorServerEvent =
  | { type: "connected"; visitor_id: string; session_id: string; agent: { name: string; welcome_message: string } }
  | { type: "ai_token"; token: string; message_id: string; sequence_id: number }
  | { type: "ai_complete"; message_id: string; content: string; citations?: unknown[]; confidence?: number; sequence_id: number }
  | { type: "operator_message"; message_id: string; content: string; operator_name: string; sequence_id: number }
  | { type: "status_change"; status: string; message?: string; sequence_id: number }
  | { type: "error"; code: string; message: string }
  | { type: "pong" };

export type WSOperatorEvent =
  | { type: "operator_message"; conversation_id: string; content: string }
  | { type: "takeover"; conversation_id: string }
  | { type: "return_to_ai"; conversation_id: string }
  | { type: "close"; conversation_id: string }
  | { type: "ping" };

export type WSOperatorServerEvent =
  | { type: "connected"; user_id: string }
  | { type: "new_conversation"; conversation_id: string; conversation?: unknown }
  | { type: "visitor_message"; conversation_id: string; message: unknown }
  | { type: "ai_suggestion"; conversation_id: string; suggestion: { content: string; citations: unknown[] } }
  | { type: "conversation_update"; conversation_id: string; status: string; operator_id?: string }
  | { type: "error"; code: string; message: string }
  | { type: "pong" };

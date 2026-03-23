"use client";

import { useEffect, useRef, useCallback } from "react";
import { WebSocketClient } from "@/lib/socket";

export function useWebSocket(client: WebSocketClient | null) {
  const clientRef = useRef(client);
  clientRef.current = client;

  useEffect(() => {
    if (client) {
      client.connect();
      return () => client.disconnect();
    }
  }, [client]);

  const send = useCallback((data: unknown) => {
    clientRef.current?.send(data);
  }, []);

  const on = useCallback((type: string, handler: (data: unknown) => void) => {
    return clientRef.current?.on(type, handler) ?? (() => {});
  }, []);

  return { send, on };
}

import { useEffect, useRef, useCallback } from "react";
import { useRobotStore } from "@/store/robotStore";
import type { RobotState } from "@/types/robot";

export function useWebSocket(robotId: string | null) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const attemptRef = useRef(0);

  const connect = useCallback(() => {
    if (!robotId) return;

    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${protocol}//${window.location.host}/ws/${robotId}`;
    console.log("[WS] connecting to", url);

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("[WS] connected");
      attemptRef.current = 0;
      useRobotStore.getState().setConnected(true);
    };

    ws.onmessage = (e) => {
      try {
        const data: RobotState = JSON.parse(e.data);
        useRobotStore.getState().setState(data);
      } catch {
        console.error("[WS] invalid message");
      }
    };

    ws.onclose = (ev) => {
      console.log("[WS] closed", ev.code, ev.reason);
      useRobotStore.getState().setConnected(false);
      attemptRef.current++;
      const delay = Math.min(1000 * attemptRef.current, 10000);
      reconnectTimer.current = setTimeout(connect, delay);
    };

    ws.onerror = (err) => {
      console.error("[WS] error", err);
      ws.close();
    };
  }, [robotId]);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);
}

import { useRobotStore } from "@/store/robotStore";
import { Home, Square } from "lucide-react";

export function TopBar() {
  const robot = useRobotStore((s) => s.robot);
  const connected = useRobotStore((s) => s.connected);

  async function handleHome() {
    try {
      const res = await fetch("/api/robots/demo/home", { method: "POST" });
      if (res.ok) {
        const state = await res.json();
        useRobotStore.getState().setState(state);
      }
    } catch {}
  }

  async function handleStop() {
    try {
      const res = await fetch("/api/robots/demo/stop", { method: "POST" });
      if (res.ok) {
        const state = await res.json();
        useRobotStore.getState().setState(state);
      }
    } catch {}
  }

  return (
    <div
      style={{
        height: "100%",
        background: "var(--bg-panel)",
        borderBottom: "1px solid var(--border)",
        display: "flex",
        alignItems: "center",
        padding: "0 16px",
        gap: "16px",
      }}
    >
      <span style={{ fontWeight: 600, fontSize: "14px" }}>
        {robot?.metadata.name ?? "Robot Twin"}
      </span>

      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto" }}>
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: connected ? "var(--success)" : "var(--danger)",
          }}
        />
        <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
          {connected ? "Connected" : "Disconnected"}
        </span>
      </div>

      <button className="btn btn-ghost" onClick={handleHome}>
        <Home size={14} />
        Home
      </button>
      <button className="btn btn-danger" onClick={handleStop}>
        <Square size={14} />
        Stop
      </button>
    </div>
  );
}

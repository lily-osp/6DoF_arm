import { useRobotStore } from "@/store/robotStore";
import type { JointDefinition } from "@/types/robot";
import { RotateCcw } from "lucide-react";
import { useRef } from "react";

const GROUPS: { label: string; ids: string[] }[] = [
  { label: "Base", ids: ["j1"] },
  { label: "Arm", ids: ["j2", "j3"] },
  { label: "Wrist", ids: ["j4", "j5", "j6"] },
];

function JointSlider({ joint }: { joint: JointDefinition }) {
  const value = useRobotStore((s) => s.state?.jointStates[joint.id] ?? joint.home);
  const lastSent = useRef(0);

  async function sendCommand(angle: number) {
    const now = Date.now();
    if (now - lastSent.current < 30) return;
    lastSent.current = now;
    try {
      const res = await fetch("/api/robots/demo/joint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jointId: joint.id, angle }),
      });
      if (res.ok) {
        const state = await res.json();
        useRobotStore.getState().setState(state);
      }
    } catch {}
  }

  function handleHome() {
    sendCommand(joint.home);
  }

  return (
    <div style={{ marginBottom: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
        <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{joint.name}</span>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
            {value.toFixed(1)}°
          </span>
          <button
            className="btn btn-ghost"
            style={{ padding: "2px 6px", fontSize: "11px" }}
            onClick={handleHome}
          >
            <RotateCcw size={10} />
          </button>
        </div>
      </div>
      <input
        type="range"
        min={joint.min}
        max={joint.max}
        step={0.5}
        value={value}
        onChange={(e) => sendCommand(Number((e.target as HTMLInputElement).value))}
      />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>
        <span>{joint.min}°</span>
        <span>{joint.max}°</span>
      </div>
    </div>
  );
}

export function JointControls() {
  const robot = useRobotStore((s) => s.robot);
  if (!robot) return null;

  return (
    <div className="panel">
      <h3 style={{ fontSize: "13px", fontWeight: 600, marginBottom: "12px" }}>Joint Controls</h3>
      {GROUPS.map((g) => {
        const joints = g.ids.map((id) => robot.joints.find((j) => j.id === id)).filter(Boolean) as JointDefinition[];
        return (
          <div key={g.label} style={{ marginBottom: "12px" }}>
            <div style={{ fontSize: "11px", fontWeight: 600, color: "var(--accent)", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              {g.label}
            </div>
            {joints.map((j) => (
              <JointSlider key={j.id} joint={j} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

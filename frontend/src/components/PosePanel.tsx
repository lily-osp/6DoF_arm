import { useRobotStore } from "@/store/robotStore";
import { Save, Trash2, Play } from "lucide-react";
import { useState } from "react";

export function PosePanel() {
  const robot = useRobotStore((s) => s.robot);
  const state = useRobotStore((s) => s.state);
  const poses = useRobotStore((s) => s.poses);
  const addPose = useRobotStore((s) => s.addPose);
  const removePose = useRobotStore((s) => s.removePose);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  if (!robot || !state) return null;

  const currentJoints = state.jointStates;

  async function handleSave() {
    if (!name.trim()) return;
    setSaving(true);
    const pose = { name: name.trim(), joints: { ...currentJoints } };
    try {
      await fetch("/api/robots/demo/poses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pose),
      });
      addPose(pose);
      setName("");
    } catch {
      addPose(pose);
      setName("");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(poseName: string) {
    await fetch(`/api/robots/demo/poses/${encodeURIComponent(poseName)}`, {
      method: "DELETE",
    }).catch(() => {});
    removePose(poseName);
  }

  async function handleLoad(joints: Record<string, number>) {
    for (const [jointId, angle] of Object.entries(joints)) {
      try {
        const res = await fetch("/api/robots/demo/joint", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jointId, angle }),
        });
        if (res.ok) {
          const newState = await res.json();
          useRobotStore.getState().setState(newState);
        }
      } catch {}
    }
  }

  async function handleHome() {
    try {
      const res = await fetch("/api/robots/demo/home", { method: "POST" });
      if (res.ok) {
        const newState = await res.json();
        useRobotStore.getState().setState(newState);
      }
    } catch {}
  }

  return (
    <div className="panel">
      <h3 style={{ fontSize: "13px", fontWeight: 600, marginBottom: "12px" }}>Poses</h3>

      <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "8px" }}>
        {Object.entries(currentJoints)
          .map(([k, v]) => `${k}: ${(v as number).toFixed(1)}°`)
          .join("  ")}
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        <input
          type="text"
          placeholder="Pose name..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSave()}
        />
        <button className="btn btn-primary" onClick={handleSave} disabled={!name.trim() || saving}>
          <Save size={14} />
        </button>
      </div>

      <button className="btn btn-ghost" style={{ width: "100%", marginBottom: "12px" }} onClick={handleHome}>
        Go Home
      </button>

      {poses.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {poses.map((p) => (
            <div
              key={p.name}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px",
                background: "var(--bg-primary)",
                borderRadius: "var(--radius)",
                fontSize: "12px",
              }}
            >
              <span>{p.name}</span>
              <div style={{ display: "flex", gap: "4px" }}>
                <button
                  className="btn btn-ghost"
                  style={{ padding: "4px 8px" }}
                  onClick={() => handleLoad(p.joints)}
                >
                  <Play size={12} />
                </button>
                <button
                  className="btn btn-ghost"
                  style={{ padding: "4px 8px" }}
                  onClick={() => handleDelete(p.name)}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

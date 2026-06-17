import { useRobotStore } from "@/store/robotStore";
import { Save, Trash2, Play, Square, Plus, GripVertical } from "lucide-react";
import { useState, useEffect, useCallback } from "react";

interface SequenceStep {
  poseName: string;
  duration: number;
}

interface Sequence {
  name: string;
  description: string;
  steps: SequenceStep[];
  loop: boolean;
}

interface PlaybackStatus {
  playing: boolean;
  sequence: string;
  currentStep: number;
  totalSteps: number;
  loop: boolean;
}

export function SequencePanel() {
  const robot = useRobotStore((s) => s.robot);
  const poses = useRobotStore((s) => s.poses);
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [selectedSequence, setSelectedSequence] = useState<Sequence | null>(null);
  const [sequenceName, setSequenceName] = useState("");
  const [playback, setPlayback] = useState<PlaybackStatus>({ playing: false, sequence: "", currentStep: 0, totalSteps: 0, loop: false });
  const [saving, setSaving] = useState(false);

  const fetchSequences = useCallback(async () => {
    try {
      const res = await fetch("/api/robots/demo/sequences");
      if (res.ok) {
        const data = await res.json();
        setSequences(data);
      }
    } catch {}
  }, []);

  const fetchPlaybackStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/robots/demo/sequences/status");
      if (res.ok) {
        const data = await res.json();
        setPlayback(data);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchSequences();
    fetchPlaybackStatus();
    const interval = setInterval(fetchPlaybackStatus, 500);
    return () => clearInterval(interval);
  }, [fetchSequences, fetchPlaybackStatus]);

  if (!robot) return null;

  async function handleSave() {
    if (!sequenceName.trim() || !selectedSequence) return;
    setSaving(true);
    const seq: Sequence = {
      ...selectedSequence,
      name: sequenceName.trim(),
    };
    try {
      await fetch("/api/robots/demo/sequences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(seq),
      });
      fetchSequences();
      setSequenceName("");
    } catch {
      fetchSequences();
      setSequenceName("");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(name: string) {
    await fetch(`/api/robots/demo/sequences/${encodeURIComponent(name)}`, {
      method: "DELETE",
    }).catch(() => {});
    fetchSequences();
    if (selectedSequence?.name === name) {
      setSelectedSequence(null);
    }
  }

  function handleNewSequence() {
    setSelectedSequence({ name: "", description: "", steps: [], loop: false });
    setSequenceName("");
  }

  function handleAddStep(poseName: string) {
    if (!selectedSequence) return;
    setSelectedSequence({
      ...selectedSequence,
      steps: [...selectedSequence.steps, { poseName, duration: 1.0 }],
    });
  }

  function handleRemoveStep(index: number) {
    if (!selectedSequence) return;
    setSelectedSequence({
      ...selectedSequence,
      steps: selectedSequence.steps.filter((_, i) => i !== index),
    });
  }

  function handleUpdateStepDuration(index: number, duration: number) {
    if (!selectedSequence) return;
    const steps = [...selectedSequence.steps];
    steps[index] = { ...steps[index], duration: Math.max(0.1, duration) };
    setSelectedSequence({ ...selectedSequence, steps });
  }

  function handleMoveStep(index: number, direction: -1 | 1) {
    if (!selectedSequence) return;
    const steps = [...selectedSequence.steps];
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= steps.length) return;
    [steps[index], steps[newIndex]] = [steps[newIndex], steps[index]];
    setSelectedSequence({ ...selectedSequence, steps });
  }

  function handleToggleLoop() {
    if (!selectedSequence) return;
    setSelectedSequence({ ...selectedSequence, loop: !selectedSequence.loop });
  }

  async function handlePlay() {
    if (!selectedSequence) return;
    if (playback.playing) {
      await fetch("/api/robots/demo/sequences/stop", { method: "POST" });
    } else {
      await fetch("/api/robots/demo/sequences/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: selectedSequence.name, loop: selectedSequence.loop }),
      });
    }
    fetchPlaybackStatus();
  }

  async function handleLoadSequence(seq: Sequence) {
    setSelectedSequence({ ...seq });
    setSequenceName(seq.name);
  }

  return (
    <div className="panel">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
        <h3 style={{ fontSize: "13px", fontWeight: 600, margin: 0 }}>Sequences</h3>
        <button className="btn btn-ghost" style={{ padding: "4px 8px" }} onClick={handleNewSequence}>
          <Plus size={12} />
        </button>
      </div>

      {playback.playing && (
        <div style={{
          padding: "8px",
          background: "rgba(74, 158, 255, 0.1)",
          border: "1px solid rgba(74, 158, 255, 0.3)",
          borderRadius: "var(--radius)",
          marginBottom: "12px",
          fontSize: "11px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent)", animation: "pulse 1s infinite" }} />
            <span style={{ fontWeight: 600 }}>Playing: {playback.sequence}</span>
          </div>
          <div style={{ color: "var(--text-muted)" }}>
            Step {playback.currentStep + 1} / {playback.totalSteps}
            {playback.loop ? " (loop)" : ""}
          </div>
          <div style={{
            marginTop: "6px",
            height: "3px",
            background: "var(--bg-primary)",
            borderRadius: "2px",
            overflow: "hidden",
          }}>
            <div style={{
              height: "100%",
              width: `${((playback.currentStep + 1) / playback.totalSteps) * 100}%`,
              background: "var(--accent)",
              transition: "width 0.3s",
            }} />
          </div>
        </div>
      )}

      {selectedSequence ? (
        <div>
          <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
            <input
              type="text"
              placeholder="Sequence name..."
              value={sequenceName}
              onChange={(e) => setSequenceName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
            />
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={!sequenceName.trim() || selectedSequence.steps.length === 0 || saving}
            >
              <Save size={14} />
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
            <label style={{ fontSize: "11px", color: "var(--text-secondary)", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={selectedSequence.loop}
                onChange={handleToggleLoop}
                style={{ accentColor: "var(--accent)" }}
              />
              Loop
            </label>
            <div style={{ flex: 1 }} />
            <button
              className={`btn ${playback.playing ? "btn-danger" : "btn-primary"}`}
              onClick={handlePlay}
              disabled={selectedSequence.steps.length === 0}
            >
              {playback.playing ? <Square size={12} /> : <Play size={12} />}
              {playback.playing ? "Stop" : "Play"}
            </button>
          </div>

          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "6px" }}>
            {selectedSequence.steps.length} step{selectedSequence.steps.length !== 1 ? "s" : ""}
          </div>

          {selectedSequence.steps.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginBottom: "12px" }}>
              {selectedSequence.steps.map((step, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "6px 8px",
                    background: "var(--bg-primary)",
                    borderRadius: "var(--radius)",
                    fontSize: "11px",
                  }}
                >
                  <GripVertical size={10} style={{ color: "var(--text-muted)", cursor: "grab" }} />
                  <span style={{ color: "var(--text-muted)", width: "16px" }}>{i + 1}.</span>
                  <span style={{ flex: 1, fontWeight: 500 }}>{step.poseName}</span>
                  <input
                    type="number"
                    value={step.duration}
                    onChange={(e) => handleUpdateStepDuration(i, parseFloat(e.target.value) || 1)}
                    style={{ width: "48px", padding: "2px 4px", fontSize: "10px", textAlign: "center" }}
                    min="0.1"
                    step="0.5"
                  />
                  <span style={{ color: "var(--text-muted)", fontSize: "10px" }}>s</span>
                  <button className="btn btn-ghost" style={{ padding: "2px" }} onClick={() => handleMoveStep(i, -1)} disabled={i === 0}>↑</button>
                  <button className="btn btn-ghost" style={{ padding: "2px" }} onClick={() => handleMoveStep(i, 1)} disabled={i === selectedSequence.steps.length - 1}>↓</button>
                  <button className="btn btn-ghost" style={{ padding: "2px" }} onClick={() => handleRemoveStep(i)}>×</button>
                </div>
              ))}
            </div>
          )}

          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "6px" }}>Add step:</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
            {poses.map((p) => (
              <button
                key={p.name}
                className="btn btn-ghost"
                style={{ padding: "4px 8px", fontSize: "10px" }}
                onClick={() => handleAddStep(p.name)}
              >
                + {p.name}
              </button>
            ))}
          </div>

          <button
            className="btn btn-ghost"
            style={{ width: "100%", marginTop: "12px" }}
            onClick={() => { setSelectedSequence(null); setSequenceName(""); }}
          >
            Cancel
          </button>
        </div>
      ) : (
        <div>
          {sequences.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {sequences.map((s) => (
                <div
                  key={s.name}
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
                  <div>
                    <div style={{ fontWeight: 500 }}>{s.name}</div>
                    <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>
                      {s.steps.length} step{s.steps.length !== 1 ? "s" : ""} {s.loop ? "(loop)" : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "4px" }}>
                    <button
                      className="btn btn-ghost"
                      style={{ padding: "4px 8px" }}
                      onClick={() => handleLoadSequence(s)}
                    >
                      <Play size={12} />
                    </button>
                    <button
                      className="btn btn-ghost"
                      style={{ padding: "4px 8px" }}
                      onClick={() => handleDelete(s.name)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: "11px", color: "var(--text-muted)", textAlign: "center", padding: "16px" }}>
              No sequences yet. Click + to create one.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { TopBar } from "./components/TopBar";
import { JointControls } from "./components/JointControls";
import { PosePanel } from "./components/PosePanel";
import { SequencePanel } from "./components/SequencePanel";
import { RobotViewer } from "./components/RobotViewer";
import { useWebSocket } from "./hooks/useWebSocket";
import { useRobotStore } from "./store/robotStore";
import { useEffect } from "react";

const ARM_DEFINITION = {
  id: "demo",
  metadata: {
    name: "6DoF Arm",
    description: "6-axis servo-driven robotic arm with gripper end-effector.",
    version: "0.1.0",
    author: "azzar",
  },
  joints: [
    { id: "j1", name: "Base Rotation", type: "revolute" as const, min: 0, max: 180, home: 92, axis: "y" as const },
    { id: "j2", name: "Shoulder", type: "revolute" as const, min: 30, max: 150, home: 85, axis: "z" as const },
    { id: "j3", name: "Elbow", type: "revolute" as const, min: 0, max: 180, home: 45, axis: "z" as const },
    { id: "j4", name: "Wrist Rotation", type: "revolute" as const, min: 0, max: 180, home: 108, axis: "x" as const },
    { id: "j5", name: "Wrist Bend", type: "revolute" as const, min: 0, max: 180, home: 80, axis: "z" as const },
    { id: "j6", name: "Gripper", type: "revolute" as const, min: 90, max: 180, home: 152, axis: "x" as const },
  ],
  links: [
    { id: "base", name: "Base", length: 60 },
    { id: "shoulder_to_elbow", name: "Upper Arm", length: 100 },
    { id: "elbow_to_wrist", name: "Forearm", length: 100 },
    { id: "wrist_to_gripper", name: "Wrist", length: 80 },
  ],
  homePose: { name: "home", joints: { j1: 92, j2: 85, j3: 45, j4: 108, j5: 80, j6: 152 } },
};

export default function App() {
  const { setRobot, setState } = useRobotStore();

  useEffect(() => {
    setRobot(ARM_DEFINITION);
    setState({ robotId: "demo", jointStates: { ...ARM_DEFINITION.homePose.joints }, timestamp: Date.now() });
  }, [setRobot, setState]);

  useWebSocket("demo");

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "320px 1fr",
        gridTemplateRows: "48px 1fr",
        height: "100vh",
        gap: 0,
      }}
    >
      <div style={{ gridColumn: "1 / -1" }}>
        <TopBar />
      </div>
      <div
        style={{
          overflowY: "auto",
          padding: "12px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <JointControls />
        <PosePanel />
        <SequencePanel />
      </div>
      <div style={{ position: "relative" }}>
        <RobotViewer />
      </div>
    </div>
  );
}

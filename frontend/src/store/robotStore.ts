import { create } from "zustand";
import type { RobotDefinition, RobotState, PoseDefinition } from "@/types/robot";

interface RobotStore {
  robot: RobotDefinition | null;
  state: RobotState | null;
  connected: boolean;
  poses: PoseDefinition[];
  setRobot: (robot: RobotDefinition) => void;
  setState: (state: RobotState) => void;
  setConnected: (connected: boolean) => void;
  setPoses: (poses: PoseDefinition[]) => void;
  addPose: (pose: PoseDefinition) => void;
  removePose: (name: string) => void;
}

export const useRobotStore = create<RobotStore>((set) => ({
  robot: null,
  state: null,
  connected: false,
  poses: [],
  setRobot: (robot) => set({ robot }),
  setState: (state) => set({ state }),
  setConnected: (connected) => set({ connected }),
  setPoses: (poses) => set({ poses }),
  addPose: (pose) =>
    set((s) => ({ poses: [...s.poses.filter((p) => p.name !== pose.name), pose] })),
  removePose: (name) =>
    set((s) => ({ poses: s.poses.filter((p) => p.name !== name) })),
}));

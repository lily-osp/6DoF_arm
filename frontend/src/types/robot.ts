export interface JointDefinition {
  id: string;
  name: string;
  type: "revolute" | "prismatic";
  min: number;
  max: number;
  home: number;
  axis: "x" | "y" | "z";
  parentLink?: string;
  childLink?: string;
  defaultSpeed?: number;
}

export interface LinkDefinition {
  id: string;
  name: string;
  length: number;
}

export interface HomePose {
  name: string;
  joints: Record<string, number>;
}

export interface RobotDefinition {
  id: string;
  metadata: { name: string; description: string; version: string; author?: string };
  joints: JointDefinition[];
  links: LinkDefinition[];
  homePose: HomePose;
}

export interface RobotState {
  robotId: string;
  jointStates: Record<string, number>;
  timestamp: number;
}

export interface PoseDefinition {
  name: string;
  description?: string;
  joints: Record<string, number>;
}

export interface JointCommand {
  jointId: string;
  angle: number;
  speed?: number;
}

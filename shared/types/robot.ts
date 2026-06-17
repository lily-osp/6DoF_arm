export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface Quaternion {
  w: number;
  x: number;
  y: number;
  z: number;
}

export interface DHParams {
  a: number;
  alpha: number;
  d: number;
  theta: number;
}

export interface RobotMetadata {
  name: string;
  description?: string;
  version: string;
  author?: string;
}

export type JointType = "revolute" | "prismatic";
export type Axis = "x" | "y" | "z";

export interface JointDefinition {
  id: string;
  name: string;
  type: JointType;
  min: number;
  max: number;
  home: number;
  axis: Axis;
  parentLink: string;
  childLink: string;
  dhParams?: DHParams;
}

export interface LinkMesh {
  file: string;
  format: "stl" | "obj" | "step";
  scale?: number;
}

export interface LinkDefinition {
  id: string;
  name: string;
  length: number;
  mesh?: LinkMesh;
}

export interface PoseDefinition {
  name: string;
  joints: Record<string, number>;
  timestamp?: string;
}

export interface CoordinateFrame {
  name: string;
  origin: Vector3D;
  orientation: Quaternion;
}

export interface RobotDefinition {
  metadata: RobotMetadata;
  joints: JointDefinition[];
  links: LinkDefinition[];
  homePose?: PoseDefinition;
  coordinateFrames?: CoordinateFrame[];
}

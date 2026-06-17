import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import { useRobotStore } from "@/store/robotStore";
import { useRef, useMemo } from "react";
import * as THREE from "three";

const DEG = Math.PI / 180;

const JOINTS = [
  { id: "j1", axis: "y" as const },
  { id: "j2", axis: "z" as const },
  { id: "j3", axis: "z" as const },
  { id: "j4", axis: "x" as const },
  { id: "j5", axis: "z" as const },
  { id: "j6", axis: "x" as const },
];

function AnimatedJoint({ index, children }: { index: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const state = useRobotStore((s) => s.state);
  const joint = JOINTS[index];

  const targetRad = useMemo(() => {
    const angle = state?.jointStates[joint.id] ?? 90;
    return (angle - 90) * DEG;
  }, [state, joint.id]);

  useFrame(() => {
    if (!ref.current) return;
    const prop = joint.axis;
    const curr = ref.current.rotation[prop];
    ref.current.rotation[prop] = curr + (targetRad - curr) * 0.18;
  });

  return <group ref={ref}>{children}</group>;
}

const M = {
  plate: () => <meshStandardMaterial color="#1a1a1f" metalness={0.7} roughness={0.3} />,
  plateInner: () => <meshStandardMaterial color="#222228" metalness={0.6} roughness={0.35} />,
  servo: () => <meshStandardMaterial color="#111115" metalness={0.3} roughness={0.55} />,
  servoTop: () => <meshStandardMaterial color="#c8a020" metalness={0.2} roughness={0.7} />,
  chrome: () => <meshStandardMaterial color="#bbb" metalness={0.95} roughness={0.08} />,
  screw: () => <meshStandardMaterial color="#888" metalness={0.9} roughness={0.12} />,
  cable: () => <meshStandardMaterial color="#cc3333" metalness={0.1} roughness={0.8} />,
  cableBlack: () => <meshStandardMaterial color="#222" metalness={0.1} roughness={0.9} />,
  bearing: () => <meshStandardMaterial color="#999" metalness={0.92} roughness={0.1} />,
  workspace: () => (
    <meshStandardMaterial
      color="#4a9eff"
      transparent
      opacity={0.03}
      side={THREE.DoubleSide}
      depthWrite={false}
    />
  ),
  workspaceRing: () => (
    <meshStandardMaterial
      color="#4a9eff"
      transparent
      opacity={0.12}
      side={THREE.DoubleSide}
      depthWrite={false}
    />
  ),
};

function Bolt({ pos, r = 0.15 }: { pos: [number, number, number]; r?: number }) {
  return (
    <mesh position={pos} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r, r, 0.2, 6]} />
      {M.screw()}
    </mesh>
  );
}

function Standoff({ pos, h }: { pos: [number, number, number]; h: number }) {
  return (
    <mesh position={pos}>
      <cylinderGeometry args={[0.25, 0.25, h, 6]} />
      {M.chrome()}
    </mesh>
  );
}

function FlangeBearing({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.8, 0.8, 0.3, 12]} />
        {M.bearing()}
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.35, 6]} />
        {M.chrome()}
      </mesh>
    </group>
  );
}

function ServoMotor({ w = 4, h = 2.3, d = 5.5 }: { w?: number; h?: number; d?: number }) {
  return (
    <group>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        {M.servo()}
      </mesh>
      <mesh position={[0, h / 2 + 0.03, 0]}>
        <boxGeometry args={[w * 0.88, 0.06, d * 0.92]} />
        <meshStandardMaterial color="#1a1a1a" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, h / 2 + 0.06, d * 0.18]}>
        <boxGeometry args={[w * 0.4, 0.04, d * 0.22]} />
        {M.servoTop()}
      </mesh>
      <mesh position={[d / 2 + 0.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.7, 0.7, 0.3, 12]} />
        {M.chrome()}
      </mesh>
      <Bolt pos={[d / 2 + 0.3, 0, 0]} r={0.18} />
    </group>
  );
}

function DualPlate({ length, width = 1.8, gap = 4.5 }: {
  length: number; width?: number; gap?: number;
}) {
  const halfGap = gap / 2;
  const y = length / 2 - 0.5;
  return (
    <group>
      <mesh position={[halfGap, 0, 0]}>
        <boxGeometry args={[width, length, 0.3]} />
        {M.plate()}
      </mesh>
      <mesh position={[-halfGap, 0, 0]}>
        <boxGeometry args={[width, length, 0.3]} />
        {M.plate()}
      </mesh>
      <mesh position={[halfGap, 0, 0]}>
        <boxGeometry args={[width * 0.85, length * 0.92, 0.08]} />
        {M.plateInner()}
      </mesh>
      <mesh position={[-halfGap, 0, 0]}>
        <boxGeometry args={[width * 0.85, length * 0.92, 0.08]} />
        {M.plateInner()}
      </mesh>
      <Standoff pos={[halfGap - 0.3, y, 0]} h={gap - 0.6} />
      <Standoff pos={[-(halfGap - 0.3), y, 0]} h={gap - 0.6} />
      <Standoff pos={[halfGap - 0.3, -y, 0]} h={gap - 0.6} />
      <Standoff pos={[-(halfGap - 0.3), -y, 0]} h={gap - 0.6} />
      <Bolt pos={[halfGap, y, 0]} />
      <Bolt pos={[-halfGap, y, 0]} />
      <Bolt pos={[halfGap, -y, 0]} />
      <Bolt pos={[-halfGap, -y, 0]} />
    </group>
  );
}

function BasePlatform() {
  return (
    <group>
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[9, 0.3, 8.4]} />
        {M.plate()}
      </mesh>
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[9, 0.1, 8.4]} />
        {M.plateInner()}
      </mesh>
      <Bolt pos={[3.8, 0.5, 3.5]} />
      <Bolt pos={[-3.8, 0.5, 3.5]} />
      <Bolt pos={[3.8, 0.5, -3.5]} />
      <Bolt pos={[-3.8, 0.5, -3.5]} />
      <Bolt pos={[3.8, 0.5, 0]} />
      <Bolt pos={[-3.8, 0.5, 0]} />
      <Bolt pos={[0, 0.5, 3.5]} />
      <Bolt pos={[0, 0.5, -3.5]} />
    </group>
  );
}

function Gripper() {
  const state = useRobotStore((s) => s.state);
  const angle = state?.jointStates["j6"] ?? 152;
  const open = (angle - 90) / 90;

  return (
    <group>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[2.5, 1.0, 3.0]} />
        {M.servo()}
      </mesh>

      <group position={[-0.6, 1.2, 0]}>
        <group rotation={[0, 0, open * 0.4]}>
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[0.25, 3.0, 1.8]} />
            {M.plate()}
          </mesh>
          <mesh position={[0.08, 1.5, 0]}>
            <boxGeometry args={[0.15, 2.8, 1.5]} />
            {M.plateInner()}
          </mesh>
          <mesh position={[0.15, 3.1, 0]}>
            <boxGeometry args={[0.2, 0.5, 1.0]} />
            {M.plate()}
          </mesh>
          <Bolt pos={[0, 3.0, 0.7]} r={0.1} />
          <Bolt pos={[0, 0.3, 0.7]} r={0.1} />
          <Bolt pos={[0, 3.0, -0.7]} r={0.1} />
          <Bolt pos={[0, 0.3, -0.7]} r={0.1} />
        </group>
      </group>

      <group position={[0.6, 1.2, 0]}>
        <group rotation={[0, 0, -open * 0.4]}>
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[0.25, 3.0, 1.8]} />
            {M.plate()}
          </mesh>
          <mesh position={[-0.08, 1.5, 0]}>
            <boxGeometry args={[0.15, 2.8, 1.5]} />
            {M.plateInner()}
          </mesh>
          <mesh position={[-0.15, 3.1, 0]}>
            <boxGeometry args={[0.2, 0.5, 1.0]} />
            {M.plate()}
          </mesh>
          <Bolt pos={[0, 3.0, 0.7]} r={0.1} />
          <Bolt pos={[0, 0.3, 0.7]} r={0.1} />
          <Bolt pos={[0, 3.0, -0.7]} r={0.1} />
          <Bolt pos={[0, 0.3, -0.7]} r={0.1} />
        </group>
      </group>
    </group>
  );
}

function EndEffectorMarker() {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (ref.current) {
      const s = 0.8 + Math.sin(clock.elapsedTime * 3) * 0.2;
      ref.current.scale.set(s, s, s);
    }
  });

  return (
    <group position={[0, 5.5, 0]}>
      <mesh ref={ref}>
        <sphereGeometry args={[0.4, 12, 6]} />
        <meshStandardMaterial color="#4a9eff" emissive="#4a9eff" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

function WorkspaceSphere() {
  const ref = useRef<THREE.Mesh>(null);

  const reach = useMemo(() => 31.3, []);

  return (
    <group position={[0, 6, 0]}>
      <mesh ref={ref}>
        <sphereGeometry args={[reach, 16, 8]} />
        {M.workspace()}
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[reach - 0.2, reach, 24]} />
        {M.workspaceRing()}
      </mesh>
    </group>
  );
}

function RobotArm() {
  return (
    <group>
      <BasePlatform />

      <AnimatedJoint index={0}>
        <group position={[0, 0.6, 0]}>
          <ServoMotor w={4.0} h={2.3} d={5.5} />

          <group position={[0, 1.5, 0]}>
            <DualPlate length={8.0} width={1.8} gap={4.5} />

            <AnimatedJoint index={1}>
              <group position={[0, 5.0, 0]}>
                <FlangeBearing pos={[2.25, 0, 0]} />
                <FlangeBearing pos={[-2.25, 0, 0]} />
                <ServoMotor w={3.8} h={2.3} d={5.5} />

                <group position={[0, 1.5, 0]}>
                  <DualPlate length={20.0} width={1.6} gap={4.0} />

                  <AnimatedJoint index={2}>
                    <group position={[0, 11.0, 0]}>
                      <FlangeBearing pos={[2.0, 0, 0]} />
                      <FlangeBearing pos={[-2.0, 0, 0]} />
                      <ServoMotor w={3.5} h={2.0} d={5.0} />

                      <group position={[0, 1.3, 0]}>
                        <DualPlate length={18.0} width={1.4} gap={3.5} />

                        <AnimatedJoint index={3}>
                          <group position={[0, 10.0, 0]}>
                            <ServoMotor w={3.0} h={1.8} d={4.5} />

                            <AnimatedJoint index={4}>
                              <group position={[0, 1.2, 0]}>
                                <DualPlate length={6.0} width={1.2} gap={3.0} />

                                <ServoMotor w={2.5} h={1.6} d={4.0} />

                                <AnimatedJoint index={5}>
                                  <group position={[0, 1.0, 0]}>
                                    <Gripper />
                                    <EndEffectorMarker />
                                  </group>
                                </AnimatedJoint>
                              </group>
                            </AnimatedJoint>
                          </group>
                        </AnimatedJoint>
                      </group>
                    </group>
                  </AnimatedJoint>
                </group>
              </group>
            </AnimatedJoint>
          </group>
        </group>
      </AnimatedJoint>
    </group>
  );
}

export function RobotViewer() {
  return (
    <Canvas
      camera={{ position: [35, 25, 35], fov: 35 }}
      style={{ background: "var(--bg-primary)" }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[40, 60, 40]} intensity={1.3} />
      <directionalLight position={[-30, 40, -25]} intensity={0.4} color="#aaccff" />
      <directionalLight position={[-25, 15, 30]} intensity={0.3} />
      <pointLight position={[0, 40, 25]} intensity={0.2} />

      <Grid
        args={[30, 30]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#1a1a2e"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#2a2a3e"
        fadeDistance={30}
        fadeStrength={1.5}
        position={[0, -0.1, 0]}
      />

      <WorkspaceSphere />
      <axesHelper args={[5]} />
      <RobotArm />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={15}
        maxDistance={100}
        maxPolarAngle={Math.PI * 0.85}
        target={[0, 15, 0]}
      />
    </Canvas>
  );
}

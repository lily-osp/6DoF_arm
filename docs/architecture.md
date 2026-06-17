# Architecture Overview

Browser-native robotics training and digital twin platform.

## System Layers

```
┌─────────────────────────────────────────────────┐
│                  Frontend (React)                │
│  Three.js Viewer │ Joint Controls │ Pose Panel  │
└──────────────────────┬──────────────────────────┘
                       │ WebSocket + REST
┌──────────────────────▼──────────────────────────┐
│                 Backend (FastAPI)                │
│  Simulation Engine │ Pose Manager │ WS Stream   │
└──────────────────────┬──────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│              Shared (Schemas + Types)            │
│  RobotDefinition │ JointDefinition │ Poses      │
└──────────────────────┬──────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│           Firmware (Arduino + ESP32)             │
│  Servo Control │ Serial Protocol │ WiFi Bridge  │
└─────────────────────────────────────────────────┘
```

## Directory Structure

```
6DoF_arm/
├── shared/                    # Shared schemas and types
│   ├── schemas/
│   │   ├── robot.schema.json  # JSON Schema for robot definitions
│   │   └── 6dof-arm.json      # Instance: current 6DoF arm
│   └── types/
│       └── robot.ts           # TypeScript type definitions
├── backend/                   # FastAPI server
│   └── app/
│       ├── main.py            # App entry, WS broadcast loop
│       ├── models/robot.py    # Pydantic models
│       ├── core/
│       │   ├── config.py      # Settings
│       │   └── simulation.py  # SimulationRobot engine
│       ├── drivers/
│       │   └── simulation.py  # SimulationDriver
│       ├── services/
│       │   └── pose_manager.py
│       └── api/routes.py      # REST endpoints
├── frontend/                  # React + Three.js
│   └── src/
│       ├── App.tsx            # Main layout
│       ├── components/
│       │   ├── RobotViewer.tsx    # 3D scene
│       │   ├── JointControls.tsx  # Joint sliders
│       │   ├── PosePanel.tsx      # Pose management
│       │   └── TopBar.tsx         # Status + controls
│       ├── store/robotStore.ts    # Zustand state
│       ├── hooks/useWebSocket.ts  # WS connection
│       └── types/robot.ts         # TS interfaces
├── firmware/                  # Microcontroller code
│   ├── arduino/               # Main controller
│   └── esp32/                 # WiFi bridge
└── examples/                  # Reference implementations
    └── arm_control_gui.py     # Original Python GUI
```

## Data Flow

1. **Joint Command**: Frontend slider → REST POST → Backend → SimulationRobot.move_joint()
2. **State Update**: SimulationRobot.tick() → RobotState → WebSocket broadcast → Frontend store
3. **Pose Save**: Frontend → REST POST → PoseManager → JSON file
4. **Pose Load**: Frontend → REST GET → PoseManager → Joint commands sent

## Running

```bash
# Terminal 1: Backend
cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload

# Terminal 2: Frontend
cd frontend && npm install && npm run dev
```

Open http://localhost:3000

## Robot Definition

Robots are defined as JSON data in `shared/schemas/`. The simulation engine loads these definitions and runs entirely in software. Hardware drivers are optional and implement the same interface.

Current robot: `6dof-arm.json` (6 revolute joints, servo-driven arm with gripper)

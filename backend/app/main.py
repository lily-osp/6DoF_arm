from __future__ import annotations

import json
import logging
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.core.config import settings
from app.drivers.simulation import SimulationDriver
from app.models.robot import RobotDefinition
from app.services.pose_manager import PoseManager
from app.services.sequence_manager import SequenceManager
from app.models.robot import PlaybackState

log = logging.getLogger(__name__)


class AppState:
    def __init__(self) -> None:
        self.definitions: dict[str, RobotDefinition] = {}
        self.drivers: dict[str, SimulationDriver] = {}
        self.pose_manager = PoseManager(settings.DATA_DIR)
        self.sequence_manager = SequenceManager(settings.DATA_DIR)
        self.ws_clients: dict[str, set[WebSocket]] = {}
        self.playback: dict[str, PlaybackState] = {}


app_state = AppState()


@asynccontextmanager
async def lifespan(app: FastAPI):
    schema_path = settings.SCHEMA_DIR / "6dof-arm.json"
    if schema_path.exists():
        raw = json.loads(schema_path.read_text())
        definition = RobotDefinition(**raw)
        app_state.definitions[definition.robot_id] = definition

        driver = SimulationDriver(definition)
        await driver.connect()
        app_state.drivers[definition.robot_id] = driver
        log.info("Loaded robot: %s (%s)", definition.name, definition.robot_id)

    sim_task = asyncio.create_task(_simulation_loop())
    bc_task = asyncio.create_task(_broadcast_loop())
    pb_task = asyncio.create_task(_playback_loop())

    yield

    sim_task.cancel()
    bc_task.cancel()
    pb_task.cancel()


import asyncio

app = FastAPI(title="Robot Digital Twin API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


async def _simulation_loop() -> None:
    interval = 1.0 / settings.SIMULATION_FPS
    while True:
        for robot_id, driver in list(app_state.drivers.items()):
            driver.tick()
        await asyncio.sleep(interval)


async def _broadcast_loop() -> None:
    while True:
        for robot_id, clients in list(app_state.ws_clients.items()):
            driver = app_state.drivers.get(robot_id)
            if not driver or not clients:
                continue
            state = driver.get_state()
            payload = json.dumps(state.model_dump())
            stale: list[WebSocket] = []
            for ws in clients:
                try:
                    await ws.send_text(payload)
                except Exception:
                    stale.append(ws)
            for ws in stale:
                clients.discard(ws)
        await asyncio.sleep(1.0 / settings.SIMULATION_FPS)


async def _playback_loop() -> None:
    import time
    while True:
        now = time.time()
        for robot_id, pb in list(app_state.playback.items()):
            if not pb.playing or not pb.steps:
                continue
            driver = app_state.drivers.get(robot_id)
            if not driver:
                continue

            step = pb.steps[pb.current_step]
            elapsed = now - pb.step_start

            if elapsed >= step.duration:
                pb.current_step += 1
                if pb.current_step >= len(pb.steps):
                    if pb.loop:
                        pb.current_step = 0
                    else:
                        pb.playing = False
                        pb.current_step = 0
                        continue
                pb.step_start = now
                step = pb.steps[pb.current_step]

            poses = app_state.pose_manager.load_poses(robot_id)
            pose = next((p for p in poses if p.name == step.poseName), None)
            if pose:
                for joint_id, angle in pose.joints.items():
                    driver.move_joint(joint_id, angle)

        await asyncio.sleep(1.0 / settings.SIMULATION_FPS)


@app.websocket("/ws/{robot_id}")
async def websocket_endpoint(websocket: WebSocket, robot_id: str) -> None:
    await websocket.accept()

    if robot_id not in app_state.drivers:
        await websocket.close(code=4004, reason="Robot not found")
        return

    clients = app_state.ws_clients.setdefault(robot_id, set())
    clients.add(websocket)

    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                await _handle_ws_message(robot_id, msg)
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        pass
    finally:
        clients.discard(websocket)


async def _handle_ws_message(robot_id: str, msg: dict[str, Any]) -> None:
    driver = app_state.drivers.get(robot_id)
    if not driver:
        return

    action = msg.get("action")
    if action == "move_joint":
        driver.move_joint(msg["jointId"], msg["angle"], msg.get("speed"))
    elif action == "move_home":
        driver.move_home()
    elif action == "stop":
        driver.stop()

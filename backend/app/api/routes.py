from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.models.robot import JointCommand, PoseDefinition, SequenceDefinition, PlaybackState

router = APIRouter(prefix="/api")


def _get_app():
    from app.main import app_state
    return app_state


@router.get("/health")
async def health():
    return {"status": "ok", "robots": len(_get_app().drivers)}


@router.get("/robots")
async def list_robots():
    state = _get_app()
    return [
        {"id": rid, "name": d.definition.name, "connected": d.robot is not None}
        for rid, d in state.drivers.items()
    ]


@router.get("/robots/{robot_id}")
async def get_robot(robot_id: str):
    state = _get_app()
    driver = state.drivers.get(robot_id)
    if not driver:
        raise HTTPException(404, f"Robot {robot_id} not found")
    return {
        "definition": driver.definition.model_dump(),
        "state": driver.get_state().model_dump(),
    }


@router.post("/robots/{robot_id}/joint")
async def move_joint(robot_id: str, cmd: JointCommand):
    state = _get_app()
    driver = state.drivers.get(robot_id)
    if not driver:
        raise HTTPException(404, f"Robot {robot_id} not found")
    try:
        driver.move_joint(cmd.jointId, cmd.angle, cmd.speed)
    except ValueError as e:
        raise HTTPException(400, str(e))
    driver.tick()
    return driver.get_state().model_dump()


@router.post("/robots/{robot_id}/home")
async def move_home(robot_id: str):
    state = _get_app()
    driver = state.drivers.get(robot_id)
    if not driver:
        raise HTTPException(404, f"Robot {robot_id} not found")
    driver.move_home()
    driver.tick()
    return driver.get_state().model_dump()


@router.post("/robots/{robot_id}/stop")
async def stop_robot(robot_id: str):
    state = _get_app()
    driver = state.drivers.get(robot_id)
    if not driver:
        raise HTTPException(404, f"Robot {robot_id} not found")
    driver.stop()
    return driver.get_state().model_dump()


@router.get("/robots/{robot_id}/poses")
async def list_poses(robot_id: str):
    state = _get_app()
    if robot_id not in state.drivers:
        raise HTTPException(404, f"Robot {robot_id} not found")
    poses = state.pose_manager.load_poses(robot_id)
    return [p.model_dump() for p in poses]


@router.post("/robots/{robot_id}/poses")
async def save_pose(robot_id: str, pose: PoseDefinition):
    state = _get_app()
    if robot_id not in state.drivers:
        raise HTTPException(404, f"Robot {robot_id} not found")
    state.pose_manager.save_pose(robot_id, pose)
    return {"ok": True}


@router.delete("/robots/{robot_id}/poses/{name}")
async def delete_pose(robot_id: str, name: str):
    state = _get_app()
    if robot_id not in state.drivers:
        raise HTTPException(404, f"Robot {robot_id} not found")
    deleted = state.pose_manager.delete_pose(robot_id, name)
    if not deleted:
        raise HTTPException(404, f"Pose {name} not found")
    return {"ok": True}


@router.get("/robots/{robot_id}/sequences")
async def list_sequences(robot_id: str):
    state = _get_app()
    if robot_id not in state.drivers:
        raise HTTPException(404, f"Robot {robot_id} not found")
    sequences = state.sequence_manager.load_sequences(robot_id)
    return [s.model_dump() for s in sequences]


@router.post("/robots/{robot_id}/sequences")
async def save_sequence(robot_id: str, sequence: SequenceDefinition):
    state = _get_app()
    if robot_id not in state.drivers:
        raise HTTPException(404, f"Robot {robot_id} not found")
    state.sequence_manager.save_sequence(robot_id, sequence)
    return {"ok": True}


@router.delete("/robots/{robot_id}/sequences/{name}")
async def delete_sequence(robot_id: str, name: str):
    state = _get_app()
    if robot_id not in state.drivers:
        raise HTTPException(404, f"Robot {robot_id} not found")
    deleted = state.sequence_manager.delete_sequence(robot_id, name)
    if not deleted:
        raise HTTPException(404, f"Sequence {name} not found")
    return {"ok": True}


@router.post("/robots/{robot_id}/sequences/play")
async def play_sequence(robot_id: str, body: dict):
    import time
    state = _get_app()
    if robot_id not in state.drivers:
        raise HTTPException(404, f"Robot {robot_id} not found")
    name = body.get("name")
    loop = body.get("loop", False)
    sequence = state.sequence_manager.get_sequence(robot_id, name)
    if not sequence:
        raise HTTPException(404, f"Sequence {name} not found")

    pb = state.playback.setdefault(robot_id, PlaybackState())
    pb.playing = True
    pb.sequence_name = name
    pb.steps = sequence.steps
    pb.current_step = 0
    pb.step_start = time.time()
    pb.loop = loop
    return {"ok": True, "playing": True, "sequence": name}


@router.post("/robots/{robot_id}/sequences/stop")
async def stop_sequence(robot_id: str):
    state = _get_app()
    pb = state.playback.get(robot_id)
    if pb:
        pb.playing = False
        pb.current_step = 0
    return {"ok": True, "playing": False}


@router.get("/robots/{robot_id}/sequences/status")
async def sequence_status(robot_id: str):
    state = _get_app()
    pb = state.playback.get(robot_id)
    if not pb:
        return {"playing": False}
    return {
        "playing": pb.playing,
        "sequence": pb.sequence_name,
        "currentStep": pb.current_step,
        "totalSteps": len(pb.steps),
        "loop": pb.loop,
    }

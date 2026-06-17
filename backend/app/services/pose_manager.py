from __future__ import annotations

import json
from pathlib import Path

from app.models.robot import PoseDefinition


class PoseManager:
    def __init__(self, data_dir: Path) -> None:
        self._data_dir = data_dir / "poses"
        self._data_dir.mkdir(parents=True, exist_ok=True)
        self._cache: dict[str, list[PoseDefinition]] = {}
        self._load_all()

    def _poses_file(self, robot_id: str) -> Path:
        return self._data_dir / f"{robot_id}.json"

    def _load_all(self) -> None:
        for f in self._data_dir.glob("*.json"):
            robot_id = f.stem
            try:
                raw = json.loads(f.read_text())
                self._cache[robot_id] = [PoseDefinition(**p) for p in raw]
            except Exception:
                self._cache[robot_id] = []

    def save_pose(self, robot_id: str, pose: PoseDefinition) -> None:
        poses = self._cache.setdefault(robot_id, [])
        poses = [p for p in poses if p.name != pose.name]
        poses.append(pose)
        self._cache[robot_id] = poses
        self._persist(robot_id)

    def load_poses(self, robot_id: str) -> list[PoseDefinition]:
        return list(self._cache.get(robot_id, []))

    def delete_pose(self, robot_id: str, name: str) -> bool:
        poses = self._cache.get(robot_id, [])
        new_poses = [p for p in poses if p.name != name]
        if len(new_poses) == len(poses):
            return False
        self._cache[robot_id] = new_poses
        self._persist(robot_id)
        return True

    def _persist(self, robot_id: str) -> None:
        poses = self._cache.get(robot_id, [])
        self._poses_file(robot_id).write_text(
            json.dumps([p.model_dump() for p in poses], indent=2)
        )

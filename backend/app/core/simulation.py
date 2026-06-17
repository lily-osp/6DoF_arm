from __future__ import annotations

import time
from typing import Callable, Any

from app.models.robot import RobotDefinition, RobotState


class SimulationRobot:
    def __init__(self, definition: RobotDefinition) -> None:
        self.definition = definition
        self.joint_states: dict[str, float] = {
            j.id: j.home for j in definition.joints
        }
        self.joint_targets: dict[str, float] = dict(self.joint_states)
        self._on_state_changed: Callable[[RobotState], Any] | None = None

    @property
    def on_state_changed(self) -> Callable[[RobotState], Any] | None:
        return self._on_state_changed

    @on_state_changed.setter
    def on_state_changed(self, cb: Callable[[RobotState], Any] | None) -> None:
        self._on_state_changed = cb

    def tick(self, dt: float = 1.0 / 30.0) -> RobotState:
        self._process_targets(dt)
        state = self.get_state()
        if self._on_state_changed:
            self._on_state_changed(state)
        return state

    def _process_targets(self, dt: float) -> None:
        for joint_id, target in list(self.joint_targets.items()):
            current = self.joint_states[joint_id]
            if abs(target - current) < 0.01:
                continue
            joint_def = self.definition.joint_map.get(joint_id)
            speed = (joint_def.defaultSpeed if joint_def else 90.0) * 2.5
            diff = target - current
            max_step = speed * dt
            if abs(diff) <= max_step:
                self.joint_states[joint_id] = target
            else:
                self.joint_states[joint_id] = current + (max_step if diff > 0 else -max_step)

    def move_joint(self, joint_id: str, angle: float, speed: float | None = None) -> None:
        joint_def = self.definition.joint_map.get(joint_id)
        if not joint_def:
            raise ValueError(f"Unknown joint: {joint_id}")
        clamped = max(joint_def.min, min(joint_def.max, angle))
        self.joint_targets[joint_id] = clamped

    def move_home(self) -> None:
        home = self.definition.homePose.joints
        for joint_id, angle in home.items():
            self.move_joint(joint_id, angle)

    def emergency_stop(self) -> None:
        self.joint_targets = dict(self.joint_states)

    def get_state(self) -> RobotState:
        return RobotState(
            robotId=self.definition.id,
            jointStates=dict(self.joint_states),
            timestamp=time.time(),
        )

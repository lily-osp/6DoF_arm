from __future__ import annotations

from abc import ABC, abstractmethod

from app.models.robot import RobotDefinition, RobotState


class BaseDriver(ABC):
    @abstractmethod
    async def connect(self) -> None: ...

    @abstractmethod
    async def disconnect(self) -> None: ...

    @abstractmethod
    def get_state(self) -> RobotState: ...

    @abstractmethod
    def move_joint(self, joint_id: str, angle: float, speed: float | None = None) -> None: ...

    @abstractmethod
    def move_home(self) -> None: ...

    @abstractmethod
    def stop(self) -> None: ...


class SimulationDriver(BaseDriver):
    def __init__(self, definition: RobotDefinition) -> None:
        self.definition = definition
        self._robot: SimulationRobot | None = None

    async def connect(self) -> None:
        from app.core.simulation import SimulationRobot
        self._robot = SimulationRobot(self.definition)

    async def disconnect(self) -> None:
        self._robot = None

    def get_state(self) -> RobotState:
        if not self._robot:
            raise RuntimeError("Driver not connected")
        return self._robot.get_state()

    def move_joint(self, joint_id: str, angle: float, speed: float | None = None) -> None:
        if not self._robot:
            raise RuntimeError("Driver not connected")
        self._robot.move_joint(joint_id, angle, speed)

    def move_home(self) -> None:
        if not self._robot:
            raise RuntimeError("Driver not connected")
        self._robot.move_home()

    def stop(self) -> None:
        if not self._robot:
            raise RuntimeError("Driver not connected")
        self._robot.emergency_stop()

    def tick(self) -> RobotState:
        if not self._robot:
            raise RuntimeError("Driver not connected")
        return self._robot.tick()

    @property
    def robot(self) -> SimulationRobot | None:
        return self._robot


from app.core.simulation import SimulationRobot  # noqa: E402

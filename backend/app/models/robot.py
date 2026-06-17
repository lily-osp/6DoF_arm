from __future__ import annotations

from pydantic import BaseModel, Field


class JointDefinition(BaseModel):
    id: str
    name: str
    type: str = "revolute"
    axis: str = "y"
    min: float = -180.0
    max: float = 180.0
    home: float = 0.0
    parentLink: str = ""
    childLink: str = ""
    defaultSpeed: float = 45.0


class LinkDefinition(BaseModel):
    id: str
    name: str
    length: float = 0.1
    jointId: str | None = None


class PoseDefinition(BaseModel):
    name: str
    description: str = ""
    joints: dict[str, float] = Field(default_factory=dict)


class RobotMetadata(BaseModel):
    name: str = ""
    description: str = ""
    version: str = "1.0.0"
    author: str = ""


class HomePose(BaseModel):
    name: str = "home"
    joints: dict[str, float] = Field(default_factory=dict)


class RobotDefinition(BaseModel):
    id: str = ""
    metadata: RobotMetadata = Field(default_factory=RobotMetadata)
    joints: list[JointDefinition] = Field(default_factory=list)
    links: list[LinkDefinition] = Field(default_factory=list)
    homePose: HomePose = Field(default_factory=HomePose)

    @property
    def robot_id(self) -> str:
        return self.id or self.metadata.name.lower().replace(" ", "-") or "unknown"

    @property
    def name(self) -> str:
        return self.metadata.name

    @property
    def joint_map(self) -> dict[str, JointDefinition]:
        return {j.id: j for j in self.joints}


class JointState(BaseModel):
    jointId: str
    angle: float


class RobotState(BaseModel):
    robotId: str
    jointStates: dict[str, float] = Field(default_factory=dict)
    timestamp: float = 0.0


class JointCommand(BaseModel):
    jointId: str
    angle: float
    speed: float | None = None


class SequenceStep(BaseModel):
    poseName: str
    duration: float = 1.0


class SequenceDefinition(BaseModel):
    name: str
    description: str = ""
    steps: list[SequenceStep] = Field(default_factory=list)
    loop: bool = False


class PlaybackState:
    def __init__(self) -> None:
        self.playing: bool = False
        self.sequence_name: str = ""
        self.steps: list[SequenceStep] = []
        self.current_step: int = 0
        self.step_start: float = 0.0
        self.loop: bool = False

from __future__ import annotations

from pathlib import Path

from pydantic_settings import BaseSettings


_PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    CORS_ORIGINS: list[str] = ["*"]
    DATA_DIR: Path = _PROJECT_ROOT / "backend" / "data"
    SCHEMA_DIR: Path = _PROJECT_ROOT / "shared" / "schemas"
    SIMULATION_FPS: int = 30

    model_config = {"env_prefix": "ROBOT_"}


settings = Settings()

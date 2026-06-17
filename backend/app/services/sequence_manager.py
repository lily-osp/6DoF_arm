from __future__ import annotations

import json
from pathlib import Path

from app.models.robot import SequenceDefinition


class SequenceManager:
    def __init__(self, data_dir: Path) -> None:
        self._data_dir = data_dir / "sequences"
        self._data_dir.mkdir(parents=True, exist_ok=True)
        self._cache: dict[str, list[SequenceDefinition]] = {}
        self._load_all()

    def _sequences_file(self, robot_id: str) -> Path:
        return self._data_dir / f"{robot_id}.json"

    def _load_all(self) -> None:
        for f in self._data_dir.glob("*.json"):
            robot_id = f.stem
            try:
                raw = json.loads(f.read_text())
                self._cache[robot_id] = [SequenceDefinition(**s) for s in raw]
            except Exception:
                self._cache[robot_id] = []

    def save_sequence(self, robot_id: str, sequence: SequenceDefinition) -> None:
        sequences = self._cache.setdefault(robot_id, [])
        sequences = [s for s in sequences if s.name != sequence.name]
        sequences.append(sequence)
        self._cache[robot_id] = sequences
        self._persist(robot_id)

    def load_sequences(self, robot_id: str) -> list[SequenceDefinition]:
        return list(self._cache.get(robot_id, []))

    def get_sequence(self, robot_id: str, name: str) -> SequenceDefinition | None:
        for s in self._cache.get(robot_id, []):
            if s.name == name:
                return s
        return None

    def delete_sequence(self, robot_id: str, name: str) -> bool:
        sequences = self._cache.get(robot_id, [])
        new_sequences = [s for s in sequences if s.name != name]
        if len(new_sequences) == len(sequences):
            return False
        self._cache[robot_id] = new_sequences
        self._persist(robot_id)
        return True

    def _persist(self, robot_id: str) -> None:
        sequences = self._cache.get(robot_id, [])
        self._sequences_file(robot_id).write_text(
            json.dumps([s.model_dump() for s in sequences], indent=2)
        )

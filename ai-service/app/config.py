import os
from dataclasses import dataclass, field
from pathlib import Path


def _bool(name: str) -> bool:
    return os.getenv(name, "false").lower() in ("1", "true")


@dataclass(frozen=True)
class Settings:
    mongodb_uri: str = field(default_factory=lambda: os.getenv("MONGODB_URI", ""))
    mongodb_db: str = field(default_factory=lambda: os.getenv("MONGODB_DB", "smartwaste"))
    models_dir: Path = field(default_factory=lambda: Path(os.getenv("MODELS_DIR", "models")))
    # Developpement seulement : accepte les donnees simulees pour entrainer et predire.
    allow_synthetic: bool = field(default_factory=lambda: _bool("AI_ALLOW_SYNTHETIC"))
    full_threshold: float = field(default_factory=lambda: float(os.getenv("FULL_THRESHOLD", "80")))
    offline_hours: float = field(default_factory=lambda: float(os.getenv("AI_OFFLINE_HOURS", "3")))
    history_days: int = field(default_factory=lambda: int(os.getenv("AI_HISTORY_DAYS", "120")))

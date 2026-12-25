"""Modele courant sur disque. On ne charge que des fichiers ecrits par ce service."""
import os
from pathlib import Path

import joblib


class Registry:
    def __init__(self, directory: Path):
        self.path = directory / "current.joblib"
        self.bundle: dict | None = None
        if self.path.exists():
            self.bundle = joblib.load(self.path)

    def save(self, bundle: dict) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".tmp")
        joblib.dump(bundle, tmp, compress=3)
        os.replace(tmp, self.path)  # jamais de fichier a moitie ecrit
        self.bundle = bundle

    @property
    def info(self) -> dict | None:
        return self.bundle and self.bundle["info"]

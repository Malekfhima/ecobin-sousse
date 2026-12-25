import logging
import threading
from collections.abc import Callable
from typing import Literal

import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from pymongo.errors import PyMongoError

from . import anomalies, features, forecast, synthetic
from .config import Settings
from .data import connect, latest_measurement, load_bins, load_hourly
from .registry import Registry

log = logging.getLogger("uvicorn.error")


class TrainRequest(BaseModel):
    """`measurements` : mesures de MongoDB. `synthetic` : donnees inventees, en developpement."""

    source: Literal["measurements", "synthetic"] = "measurements"


def create_app(settings: Settings | None = None, open_db: Callable = connect) -> FastAPI:
    settings = settings or Settings()
    registry = Registry(settings.models_dir)
    db = open_db(settings)
    training = threading.Lock()
    app = FastAPI(title="EcoBin IA", docs_url="/docs")

    @app.exception_handler(PyMongoError)
    def database_error(_request, exc):
        from fastapi.responses import JSONResponse

        log.error("MongoDB: %s", exc)
        return JSONResponse({"detail": "Base de données inaccessible."}, status_code=503)

    def usable_bundle() -> dict | None:
        """Un modele synthetique n'est jamais applique si l'environnement ne l'autorise pas."""
        bundle = registry.bundle
        if bundle and bundle["info"]["data_source"] == "synthetic" and not settings.allow_synthetic:
            return None
        return bundle

    def status() -> dict:
        bundle = usable_bundle()
        return {"model": bundle and bundle["info"], "synthetic_allowed": settings.allow_synthetic}

    @app.get("/health")
    def health():
        return {"status": "ok", "model": registry.info and registry.info["version"]}

    @app.get("/model")
    def model():
        return status()

    @app.post("/train")
    def train(req: TrainRequest):
        if req.source == "synthetic":
            if not settings.allow_synthetic:
                raise HTTPException(403, "Les données synthétiques sont désactivées sur ce serveur.")
            hourly = synthetic.generate()
        else:
            hourly = load_hourly(db, settings.history_days, settings.allow_synthetic)
        if not training.acquire(blocking=False):
            raise HTTPException(409, "Un entraînement est déjà en cours.")
        try:
            feats = features.build(hourly)
            models, metrics = forecast.train(feats)
            try:
                forest, forest_metrics = anomalies.train(feats)
            except ValueError:
                forest, forest_metrics = None, None
            now = pd.Timestamp.now(tz="UTC")
            info = {
                "version": f"v{now:%Y%m%d-%H%M%S}",
                "trained_at": now.isoformat(),
                # Une seule mesure simulee suffit a marquer tout le modele.
                "data_source": "synthetic" if hourly["simulated"].any() else "real",
                "rows": len(hourly),
                "bins": int(hourly["bin_id"].nunique()),
                "days": int((hourly["ts"].max() - hourly["ts"].min()).days),
                "forecast": metrics,
                "anomaly": forest_metrics,
            }
            registry.save({"info": info, "models": models, "forest": forest})
            log.info("Modele %s entraine (%s)", info["version"], info["data_source"])
            return info
        except forecast.NotEnoughData as e:
            raise HTTPException(422, str(e)) from e
        finally:
            training.release()

    @app.post("/analyze")
    def analyze():
        """Predictions et anomalies de tous les bacs, a partir des dernieres mesures."""
        now = pd.Timestamp.now(tz="UTC")
        bundle = usable_bundle()
        bins = load_bins(db)
        # L'etat affiche vient de toutes les mesures recues, simulees comprises.
        hourly = load_hourly(db, 14, include_simulated=True)
        bins["last_seen"] = latest_measurement(bins, hourly)
        feats = features.build(hourly)
        return {
            "generated_at": now.isoformat(),
            **status(),
            "predictions": forecast.predict(
                feats, bins, bundle and bundle["models"], settings.full_threshold, settings.offline_hours, now
            ),
            "anomalies": anomalies.detect(feats, bins, bundle and bundle["forest"], settings.offline_hours, now),
        }

    return app

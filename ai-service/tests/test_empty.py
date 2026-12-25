"""Premiere installation : base vide, ou bacs enregistres sans aucune mesure."""
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app import main
from app.config import Settings

NEW_BIN = {"bin_id": "BIN-001", "fill_pct": 0, "status": "OK", "height_cm": 100, "last_seen": None}


@pytest.mark.parametrize("bins", [[], [NEW_BIN]])
def test_analyze_without_measurements(tmp_path, bins):
    db = {"bins": MagicMock(), "measurements": MagicMock()}
    db["bins"].find.return_value = bins
    db["measurements"].aggregate.return_value = []
    api = TestClient(main.create_app(Settings(models_dir=tmp_path), open_db=lambda _s: db))
    body = api.post("/analyze").json()
    assert [p["reason"] for p in body["predictions"]] == ["NO_DATA"] * len(bins)
    assert body["anomalies"] == []
    assert api.post("/train", json={}).status_code == 422

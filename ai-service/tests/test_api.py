import pandas as pd
import pytest
from fastapi.testclient import TestClient
from helpers import bins_of

from app import main, synthetic
from app.config import Settings


@pytest.fixture
def client(tmp_path, monkeypatch):
    def make(allow_synthetic, simulated=True):
        now = pd.Timestamp.now(tz="UTC")
        data = synthetic.generate(bins=4, days=20, end=now).assign(simulated=simulated)

        def load(_db, _days, include_simulated):
            return data if include_simulated else data[~data["simulated"]]

        monkeypatch.setattr(main, "load_hourly", load)
        monkeypatch.setattr(main, "load_bins", lambda _db: bins_of(data, last_seen=now))
        settings = Settings(models_dir=tmp_path, allow_synthetic=allow_synthetic)
        return TestClient(main.create_app(settings, open_db=lambda _s: None))

    return make


def test_api_labels_simulated_data(client):
    api = client(allow_synthetic=True)
    assert api.post("/analyze").json()["predictions"][0]["method"] == "trend"
    assert api.post("/train", json={}).json()["data_source"] == "synthetic"
    body = api.post("/analyze").json()
    assert body["model"]["data_source"] == "synthetic" and body["predictions"][0]["method"] == "model"

    # Le meme modele, sur un serveur de production : ignore.
    prod = client(allow_synthetic=False)
    assert prod.get("/model").json()["model"] is None
    assert prod.post("/analyze").json()["predictions"][0]["method"] == "trend"
    assert prod.post("/train", json={"source": "synthetic"}).status_code == 403
    assert prod.post("/train", json={}).status_code == 422  # que des mesures simulees


def test_api_trains_on_real_measurements(client):
    api = client(allow_synthetic=False, simulated=False)
    assert api.post("/train", json={}).json()["data_source"] == "real"
    assert api.get("/health").json()["model"]

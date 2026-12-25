import pandas as pd
import pytest
from helpers import NOW, bins_of, series

from app import features, forecast


@pytest.fixture(scope="module")
def trained(feats):
    return forecast.train(feats)


def test_target_ignores_windows_with_a_collection():
    f = features.build(series([50.0, 55, 60, 65, 5, 10, 15, 20, 25, 30, 35, 40]))
    assert pd.isna(f["target_6h"].iloc[0])  # vide entre-temps
    assert f["target_6h"].iloc[4] == 30
    assert f["hours_since_empty"].iloc[4] == 0
    assert (f["rate_3h"].dropna() >= 0).all()


def test_models_beat_nothing_and_metrics_are_complete(trained):
    models, metrics = trained
    assert set(models) == {6, 12, 24}
    for m in metrics.values():
        assert set(m["models"]) == {"trend", "linear_regression", "random_forest", "xgboost"}
        assert m["models"][m["selected"]]["r2"] > 0.8


def test_training_refuses_short_history():
    with pytest.raises(forecast.NotEnoughData):
        forecast.train(features.build(series([float(i % 90) for i in range(48)])))
    with pytest.raises(forecast.NotEnoughData):
        forecast.train(features.build(series([])))


def test_predictions_are_ordered_and_bounded(hourly, feats, trained):
    for models in (trained[0], None):
        out = forecast.predict(feats, bins_of(hourly), models, 80, 3, NOW)
        assert len(out) == 8
        for p in out:
            assert p["fill_now"] <= p["fill_6h"] <= p["fill_12h"] <= p["fill_24h"] <= 100
            assert p["method"] == ("model" if models else "trend")


def test_time_to_full_and_recommendation():
    assert forecast.hours_to_full({0: 85, 6: 90, 12: 95, 24: 100}, 80) == 0
    assert forecast.hours_to_full({0: 60, 6: 70, 12: 90, 24: 100}, 80) == 9
    assert forecast.hours_to_full({0: 10, 6: 16, 12: 22, 24: 34}, 80) == 70
    assert forecast.hours_to_full({0: 10, 6: 10, 12: 10, 24: 10}, 80) is None
    assert forecast.recommendation("FIRE", 5, None, 80) == "NOW"
    assert forecast.recommendation("OK", 60, 9, 80) == "TODAY"
    assert forecast.recommendation("OK", 60, 20, 80) == "TOMORROW"
    assert forecast.recommendation("OK", 10, None, 80) == "NONE"


def test_no_invented_prediction_without_data():
    f = features.build(series([20.0, 22, 24, 26, 28, 30]))
    bins = pd.DataFrame({
        "bin_id": ["B", "VIDE"], "fill": [30, 0], "status": "OK", "height_cm": 100,
        "last_seen": [NOW - pd.Timedelta(hours=10), pd.NaT], "emptied_at": pd.to_datetime([None, None], utc=True),
    })
    offline, empty = forecast.predict(f, bins, None, 80, 3, NOW)
    assert (offline["reason"], empty["reason"]) == ("SENSOR_OFFLINE", "NO_DATA")
    assert offline["fill_24h"] is None and empty["fill_24h"] is None


def test_prediction_restarts_after_a_collection():
    f = features.build(series([float(i * 2) for i in range(40)]))
    bins = bins_of(series([78.0]), fill=0.0, emptied_at=NOW - pd.Timedelta(minutes=1))
    [p] = forecast.predict(f, bins, None, 80, 3, NOW)
    assert (p["fill_now"], p["fill_6h"], p["recommendation"]) == (0, 12, "NONE")

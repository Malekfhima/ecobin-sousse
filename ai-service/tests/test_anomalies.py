import pandas as pd
from helpers import NOW, bins_of, series

from app import anomalies, features


def kinds(hourly_frame, forest=None, **override):
    f = features.build(hourly_frame)
    return {a["type"] for a in anomalies.detect(f, bins_of(hourly_frame, **override), forest, 3, NOW)}


def test_anomaly_rules():
    slow = [10 + i * 0.5 for i in range(60)]
    assert kinds(series(slow)) == set()
    assert kinds(series(slow), last_seen=NOW - pd.Timedelta(hours=5)) == {"SENSOR_OFFLINE"}
    assert kinds(series([*slow[:-1], slow[-2] + 45])) == {"FAST_FILL"}
    assert kinds(series(slow, distance_max=300)) == {"INVALID_DISTANCE"}
    assert kinds(series(slow, temp=150.0)) == {"INVALID_TEMPERATURE"}
    assert kinds(series(slow, battery=0.4)) == {"INVALID_BATTERY"}
    assert kinds(series([40.0] * 60)) == {"SENSOR_STUCK"}
    assert kinds(series([70.0] * 30 + [2.0] + [3.0] * 5)) == set()  # une collecte n'est pas une anomalie


def test_isolation_forest_finds_injected_anomalies(hourly, feats):
    forest, metrics = anomalies.train(feats)
    assert metrics["precision"] > 0.7 and metrics["recall"] > 0.7
    odd = hourly.copy()
    odd.loc[odd.groupby("bin_id").tail(1).index[0], "battery"] = 3.0
    assert "UNUSUAL_PATTERN" in kinds(odd, forest)


def test_switching_from_simulator_to_real_sensor_is_not_an_anomaly(hourly, feats):
    forest, _ = anomalies.train(feats)
    last = hourly.groupby("bin_id").tail(1).index

    def alerts_on_last_hour(simulated_before):
        frame = hourly.assign(simulated=simulated_before)
        frame.loc[last, "battery"] = 3.0
        frame.loc[last, "simulated"] = False
        found = anomalies.detect(features.build(frame), bins_of(frame), forest, 3, NOW)
        return [a for a in found if a["detected_at"] == frame.loc[last[0], "last_ts"].isoformat()]

    assert len(alerts_on_last_hour(simulated_before=False)) == len(last)  # vraie chute de tension
    assert alerts_on_last_hour(simulated_before=True) == []

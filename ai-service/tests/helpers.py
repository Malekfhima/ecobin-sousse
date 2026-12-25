import pandas as pd

NOW = pd.Timestamp("2026-06-15T12:30:00Z")


def bins_of(hourly, **override):
    last = hourly.groupby("bin_id").tail(1)
    data = {
        "bin_id": last["bin_id"].tolist(), "fill": last["fill"].tolist(), "status": "OK", "height_cm": 100,
        "last_seen": NOW - pd.Timedelta(minutes=5), "emptied_at": pd.NaT,
    }
    bins = pd.DataFrame(data | override)
    bins["emptied_at"] = pd.to_datetime(bins["emptied_at"], utc=True)
    return bins


def series(fills, **cols):
    ts = pd.date_range(end=NOW.floor("h"), periods=len(fills), freq="h")
    distance = [100 - f * 0.95 for f in fills]
    return pd.DataFrame({
        "bin_id": "B", "ts": ts, "last_ts": ts, "fill": fills, "temp": 25.0, "battery": 3.9,
        "distance_min": distance, "distance_max": distance, "simulated": False,
    } | cols)

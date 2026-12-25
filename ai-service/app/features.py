import numpy as np
import pandas as pd

HORIZONS = (6, 12, 24)
FEATURES = [
    "fill", "rate_3h", "rate_6h", "rate_24h", "rate_72h", "hours_since_empty",
    "hour_sin", "hour_cos", "is_weekend", "temp",
]
EMPTIED_DROP = 15  # une baisse d'au moins 15 points = bac vide
MAX_GAP_HOURS = 3
TIMEZONE = "Africa/Tunis"


def _one_bin(g: pd.DataFrame) -> pd.DataFrame:
    g = g.set_index("ts").asfreq("h")
    g["fill"] = g["fill"].ffill(limit=MAX_GAP_HOURS)
    g[["temp", "battery"]] = g[["temp", "battery"]].ffill(limit=MAX_GAP_HOURS)
    simulated = g["simulated"].astype("boolean").ffill()
    # Passage du simulateur au vrai capteur : les deux mesures ne se comparent pas.
    g["source_changed"] = (simulated != simulated.shift()).fillna(False).astype(bool)
    step = g["fill"].diff().mask(g["source_changed"])
    g["emptied"] = step <= -EMPTIED_DROP
    # Apport de dechets : sans les collectes ni les petites baisses dues au bruit.
    g["growth"] = step.where(~g["emptied"], g["fill"])
    for hours in (3, 6, 24, 72):
        rate = g["growth"].rolling(hours, min_periods=max(2, hours // 4)).mean()
        g[f"rate_{hours}h"] = rate.clip(lower=0)
    group = g["emptied"].cumsum()
    g["hours_since_empty"] = g.groupby(group).cumcount().clip(upper=240).astype(float)
    for h in HORIZONS:
        future = g["fill"].shift(-h) - g["fill"]
        # Une collecte pendant la fenetre cache le remplissage reel : fenetre ignoree.
        collected = group.shift(-h) != group
        g[f"target_{h}h"] = future.mask(collected).clip(lower=0)
    return g


def build(hourly: pd.DataFrame) -> pd.DataFrame:
    if hourly.empty:
        return pd.DataFrame(columns=["bin_id", "ts", *FEATURES])
    parts = []
    for bin_id, g in hourly.groupby("bin_id", sort=False):
        part = _one_bin(g.drop(columns="bin_id")).reset_index()
        part["bin_id"] = bin_id
        parts.append(part)
    df = pd.concat(parts, ignore_index=True)
    local = df["ts"].dt.tz_convert(TIMEZONE)
    df["hour_sin"] = np.sin(2 * np.pi * local.dt.hour / 24)
    df["hour_cos"] = np.cos(2 * np.pi * local.dt.hour / 24)
    df["is_weekend"] = (local.dt.day_of_week >= 5).astype(float)
    return df

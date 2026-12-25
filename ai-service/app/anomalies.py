"""Anomalies des capteurs : regles explicables, completees par un Isolation Forest."""
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.metrics import precision_score, recall_score

# Des variations, pas des niveaux : une batterie qui se decharge lentement est normale.
IF_FEATURES = ["growth_1h", "temp_step", "battery_step"]
LABELS = {"growth_1h": "remplissage", "temp_step": "variation de température", "battery_step": "variation de batterie"}
# Ecart-type minimal : un capteur tres regulier ne doit pas signaler le moindre bruit.
MIN_SPREAD = {"growth_1h": 0.5, "temp_step": 0.5, "battery_step": 0.02}
CONTAMINATION = 0.002
MIN_ROWS = 300
WINDOW_HOURS = 24
STUCK_HOURS = 48


def signals(feats: pd.DataFrame) -> pd.DataFrame:
    df = feats.copy()
    by_bin = df.groupby("bin_id")
    df["growth_1h"] = df["growth"]
    df["temp_step"] = by_bin["temp"].diff()
    df["battery_step"] = by_bin["battery"].diff()
    df.loc[df["source_changed"], IF_FEATURES] = np.nan
    return df


def spread(rows: pd.DataFrame) -> pd.DataFrame:
    """Variation habituelle de chaque bac."""
    return rows.groupby("bin_id")[IF_FEATURES].std().fillna(0).clip(lower=pd.Series(MIN_SPREAD), axis=1)


def deviations(rows: pd.DataFrame, usual: pd.DataFrame) -> np.ndarray:
    """Ecarts ramenes au comportement du bac, plus le plus grand des trois."""
    z = rows[IF_FEATURES].to_numpy() / usual.loc[rows["bin_id"]].to_numpy()
    return np.column_stack([z, np.abs(z).max(axis=1)])


def train(feats: pd.DataFrame) -> tuple[IsolationForest, dict]:
    """Precision et rappel mesures sur la fin de l'historique, avec des anomalies injectees."""
    rows = signals(feats).dropna(subset=IF_FEATURES)
    if len(rows) < MIN_ROWS:
        raise ValueError("historique insuffisant")

    def forest(x):
        return IsolationForest(
            n_estimators=150, max_samples=min(2048, len(x)), contamination=CONTAMINATION, random_state=0, n_jobs=4
        ).fit(x)

    rows = rows.sort_values("ts")
    cut = int(len(rows) * 0.8)
    past, held_out = rows.iloc[:cut], rows.iloc[cut:]
    usual = spread(past)
    held_out = held_out[held_out["bin_id"].isin(usual.index)].reset_index(drop=True)
    rng = np.random.default_rng(0)
    injected = rng.choice(len(held_out), max(10, len(held_out) // 30), replace=False)
    truth = np.zeros(len(held_out), dtype=int)
    truth[injected] = 1
    for n, i in enumerate(injected):
        kind = n % 3
        if kind == 0:
            held_out.loc[i, "growth_1h"] += rng.uniform(25, 60)
        elif kind == 1:
            held_out.loc[i, "temp_step"] += rng.uniform(15, 40)
        else:
            held_out.loc[i, "battery_step"] -= rng.uniform(0.4, 1.0)
    predicted = (forest(deviations(past, usual)).predict(deviations(held_out, usual)) == -1).astype(int)
    metrics = {
        "precision": round(float(precision_score(truth, predicted, zero_division=0)), 3),
        "recall": round(float(recall_score(truth, predicted, zero_division=0)), 3),
        "injected": len(injected),
    }
    return forest(deviations(rows, spread(rows))), metrics


def _fr(value: float, digits: int = 0) -> str:
    return f"{value:.{digits}f}".replace(".", ",")


def detect(feats: pd.DataFrame, bins: pd.DataFrame, forest: IsolationForest | None, offline_hours: float,
           now: pd.Timestamp) -> list[dict]:
    found: dict[tuple[str, str], dict] = {}

    def add(bin_id, kind, severity, message, at, value=None, method="rule"):
        # Une seule anomalie par bac et par type : la plus recente.
        found[(bin_id, kind)] = {
            "bin_id": bin_id, "type": kind, "severity": severity, "message": message, "method": method,
            "detected_at": at.isoformat(), "value": None if value is None else round(float(value), 2),
        }

    for b in bins.itertuples():
        if pd.notna(b.last_seen) and now - b.last_seen > pd.Timedelta(hours=offline_hours):
            silence = (now - b.last_seen).total_seconds() / 3600
            text = f"{_fr(silence)} h" if silence < 48 else f"{_fr(silence / 24)} jours"
            add(b.bin_id, "SENSOR_OFFLINE", "HIGH", f"Aucune mesure depuis {text}.", b.last_seen, silence)
    if feats.empty:
        return list(found.values())

    heights = bins.set_index("bin_id")["height_cm"]
    df = signals(feats)
    for bin_id, g in df[df["bin_id"].isin(heights.index)].groupby("bin_id"):
        recent = g[g["ts"] > now - pd.Timedelta(hours=WINDOW_HOURS)]
        measured = recent.dropna(subset=["last_ts"])
        height = heights[bin_id] if pd.notna(heights[bin_id]) else 100
        for r in measured.itertuples():
            if r.distance_min <= 0 or r.distance_max > height * 1.2:
                bad = r.distance_min if r.distance_min <= 0 else r.distance_max
                add(bin_id, "INVALID_DISTANCE", "HIGH", f"Distance impossible : {_fr(bad)} cm pour un bac de {_fr(height)} cm.", r.last_ts, bad)
            if not -20 <= r.temp <= 90:
                add(bin_id, "INVALID_TEMPERATURE", "HIGH", f"Température impossible : {_fr(r.temp)} °C.", r.last_ts, r.temp)
            if not 2.5 <= r.battery <= 5:
                add(bin_id, "INVALID_BATTERY", "MEDIUM", f"Tension de batterie impossible : {_fr(r.battery, 2)} V.", r.last_ts, r.battery)

        past = g[g["ts"] <= now - pd.Timedelta(hours=WINDOW_HOURS)]["growth"].dropna()
        limit = max(20, 4 * past.quantile(0.95)) if len(past) >= 24 else 40
        for r in measured[measured["growth"] >= limit].itertuples():
            add(bin_id, "FAST_FILL", "MEDIUM", f"Remplissage inhabituel : +{_fr(r.growth)} points en 1 h.", r.last_ts, r.growth)

        frozen = g[g["ts"] > now - pd.Timedelta(hours=STUCK_HOURS)].dropna(subset=["last_ts"])
        if len(frozen) >= STUCK_HOURS * 0.8 and frozen["distance_max"].max() == frozen["distance_min"].min():
            add(bin_id, "SENSOR_STUCK", "MEDIUM", f"Distance strictement identique depuis {STUCK_HOURS} h : capteur bloqué ?", frozen["last_ts"].iloc[-1])

        if forest is None:
            continue
        rows = measured.dropna(subset=IF_FEATURES)
        if rows.empty:
            continue
        explained = any(b == bin_id for b, _ in found)
        usual = spread(g)
        odd = rows[forest.predict(deviations(rows, usual)) == -1]
        if len(odd) and len(g) >= STUCK_HOURS and not explained:
            r = odd.iloc[-1]
            main = (r[IF_FEATURES].astype(float) / usual.loc[bin_id]).abs().idxmax()
            add(bin_id, "UNUSUAL_PATTERN", "LOW", f"Comportement inhabituel ({LABELS[main]}).", r["last_ts"], method="isolation_forest")
    return list(found.values())

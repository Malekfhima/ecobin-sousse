"""Prediction du remplissage : comparaison des modeles, choix, puis prediction."""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.pipeline import make_pipeline
from xgboost import XGBRegressor

from .features import FEATURES, HORIZONS

MIN_ROWS = 500
MIN_DAYS = 14
MAX_ROWS = 40_000
MAX_HOURS_TO_FULL = 24 * 7


class NotEnoughData(Exception):
    pass


class Trend:
    """Reference sans apprentissage : le bac continue de se remplir a son rythme recent."""

    def __init__(self, horizon: int):
        self.horizon = horizon

    def fit(self, _x, _y):
        return self

    def predict(self, x: pd.DataFrame) -> np.ndarray:
        rate = x["rate_24h"].fillna(x["rate_72h"]).fillna(x["rate_6h"]).fillna(x["rate_3h"]).fillna(0)
        return (rate * self.horizon).to_numpy()


def candidates(horizon: int) -> dict:
    return {
        "trend": lambda: Trend(horizon),
        "linear_regression": lambda: make_pipeline(SimpleImputer(), LinearRegression()),
        "random_forest": lambda: make_pipeline(
            SimpleImputer(), RandomForestRegressor(n_estimators=120, min_samples_leaf=5, n_jobs=4, random_state=0)
        ),
        "xgboost": lambda: XGBRegressor(
            n_estimators=250, max_depth=5, learning_rate=0.05, subsample=0.8, colsample_bytree=0.8, n_jobs=4, random_state=0
        ),
    }


def _levels(x: pd.DataFrame, delta: np.ndarray) -> np.ndarray:
    """Le niveau ne baisse pas sans collecte et ne depasse pas 100 %."""
    fill = x["fill"].to_numpy()
    return np.clip(fill + np.maximum(delta, 0), fill, 100)


def _score(truth: np.ndarray, predicted: np.ndarray) -> dict:
    return {
        "mae": round(float(mean_absolute_error(truth, predicted)), 2),
        "rmse": round(float(root_mean_squared_error(truth, predicted)), 2),
        "r2": round(float(r2_score(truth, predicted)), 3),
    }


def train(feats: pd.DataFrame) -> tuple[dict, dict]:
    """Renvoie ({horizon: modele}, {horizon: metriques}).

    Separation dans le temps (70 % / 15 % / 15 %) : les donnees futures ne servent jamais a
    apprendre. La validation choisit le modele, le test mesure sa qualite.
    """
    usable = feats.dropna(subset=["fill", "rate_3h"])
    days = (usable["ts"].max() - usable["ts"].min()).days if len(usable) else 0
    if len(usable) < MIN_ROWS or days < MIN_DAYS:
        raise NotEnoughData(
            f"Il faut au moins {MIN_DAYS} jours et {MIN_ROWS} heures de mesures "
            f"(disponible : {days} jour(s), {len(usable)} heure(s))."
        )
    start, span = usable["ts"].min(), usable["ts"].max() - usable["ts"].min()
    val_start, test_start = start + span * 0.70, start + span * 0.85

    models, metrics = {}, {}
    for h in HORIZONS:
        rows = usable.dropna(subset=[f"target_{h}h"])
        # Purge : la cible d'une ligne d'apprentissage ne deborde pas sur la periode suivante.
        end = rows["ts"] + pd.Timedelta(hours=h)
        fit, val = rows[end < val_start], rows[(rows["ts"] >= val_start) & (end < test_start)]
        fit_all, test = rows[end < test_start], rows[rows["ts"] >= test_start]
        if min(len(fit), len(val), len(test)) < 30:
            raise NotEnoughData("Trop peu de périodes sans collecte pour évaluer les modèles.")

        def fitted(make, part):
            part = part.sample(min(len(part), MAX_ROWS), random_state=0)
            return make().fit(part[FEATURES], part[f"target_{h}h"])

        def evaluate(model, part):
            truth = (part["fill"] + part[f"target_{h}h"]).to_numpy()
            return _score(truth, _levels(part, model.predict(part[FEATURES])))

        makers = candidates(h)
        validation = {name: evaluate(fitted(make, fit), val)["mae"] for name, make in makers.items()}
        best = min(validation, key=validation.get)
        metrics[f"{h}h"] = {
            "selected": best,
            "test_rows": len(test),
            "models": {name: evaluate(fitted(make, fit_all), test) for name, make in makers.items()},
        }
        models[h] = fitted(makers[best], rows)
    return models, metrics


def hours_to_full(levels: dict[int, float], threshold: float) -> float | None:
    """Interpole entre les horizons, puis prolonge le rythme moyen sur 24 h (7 jours au plus)."""
    points = sorted(levels.items())
    if points[0][1] >= threshold:
        return 0.0
    for (h0, l0), (h1, l1) in zip(points, points[1:]):
        if l1 >= threshold:
            return round(h0 + (threshold - l0) / (l1 - l0) * (h1 - h0), 1)
    rate = (points[-1][1] - points[0][1]) / 24
    if rate <= 0.01:
        return None
    hours = 24 + (threshold - points[-1][1]) / rate
    return round(hours, 1) if hours <= MAX_HOURS_TO_FULL else None


def recommendation(status: str | None, fill: float, hours: float | None, threshold: float) -> str:
    if status == "FIRE" or fill >= threshold:
        return "NOW"
    if hours is None or hours > 24:
        return "NONE"
    return "TODAY" if hours <= 12 else "TOMORROW"


def predict(feats: pd.DataFrame, bins: pd.DataFrame, models: dict | None, threshold: float, stale_hours: float,
            now: pd.Timestamp) -> list[dict]:
    latest = feats.dropna(subset=["fill"]).groupby("bin_id").tail(1).set_index("bin_id") if len(feats) else feats
    result = []
    for b in bins.itertuples():
        item = {
            "bin_id": b.bin_id, "method": None, "reason": None, "as_of": None, "fill_now": None,
            "fill_6h": None, "fill_12h": None, "fill_24h": None, "hours_to_full": None,
        }
        result.append(item)
        row = latest.loc[[b.bin_id]] if b.bin_id in latest.index else None
        if row is None or pd.isna(b.last_seen):
            item["reason"] = "NO_DATA"
        elif now - b.last_seen > pd.Timedelta(hours=stale_hours):
            item["reason"] = "SENSOR_OFFLINE"
        elif pd.isna(row["rate_3h"].iloc[0]):
            item["reason"] = "TOO_SHORT"
        fill = float(b.fill) if pd.notna(b.fill) else 0.0
        if item["reason"]:
            item["recommendation"] = recommendation(b.status, fill, None, threshold)
            continue

        # Le niveau affiche dans l'application fait foi : il tient compte de la derniere collecte.
        x = row[FEATURES].assign(fill=fill)
        if pd.notna(b.emptied_at) and b.emptied_at > row["last_ts"].iloc[0]:
            x["hours_since_empty"] = (now - b.emptied_at).total_seconds() / 3600
        levels = {0: fill}
        for h in HORIZONS:
            delta = (models[h] if models else Trend(h)).predict(x)
            levels[h] = max(float(_levels(x, delta)[0]), levels[max(levels)])
        hours = hours_to_full(levels, threshold)
        item.update(
            method="model" if models else "trend",
            as_of=b.last_seen.isoformat(),
            fill_now=round(fill, 1),
            hours_to_full=hours,
            recommendation=recommendation(b.status, fill, hours, threshold),
            **{f"fill_{h}h": round(levels[h], 1) for h in HORIZONS},
        )
    return result

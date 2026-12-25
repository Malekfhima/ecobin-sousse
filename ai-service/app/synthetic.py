"""Donnees synthetiques, pour le developpement et les tests uniquement.

Un modele entraine dessus est toujours marque `data_source: synthetic`.
"""
import numpy as np
import pandas as pd

HEIGHT_CM = 100
DEAD_ZONE_CM = 5


def generate(bins: int = 20, days: int = 45, seed: int = 42, end: pd.Timestamp | None = None) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    end = (end or pd.Timestamp.now(tz="UTC")).floor("h")
    index = pd.date_range(end=end, periods=days * 24, freq="h")
    hour, weekend = index.hour.to_numpy(), index.day_of_week.to_numpy() >= 5
    # Depots plus nombreux le matin, le midi et le soir.
    peaks = sum(np.exp(-((hour - h) ** 2) / 4) for h in (8, 13, 20))
    profile = (0.25 + peaks) / (0.25 + peaks).mean()

    frames = []
    for b in range(bins):
        daily = rng.uniform(12, 45)  # points de remplissage par jour
        weekend_factor = rng.uniform(0.7, 1.4)
        growth = daily / 24 * profile * np.where(weekend, weekend_factor, 1) * rng.gamma(4, 0.25, len(index))
        fill, level, collect_at = np.empty(len(index)), rng.uniform(0, 60), rng.uniform(75, 98)
        for i, g in enumerate(growth):
            level = min(100.0, level + g)
            if level >= collect_at and 6 <= hour[i] <= 14:
                level, collect_at = rng.uniform(0, 3), rng.uniform(75, 98)
            fill[i] = level
        fill = np.clip(fill + rng.normal(0, 0.4, len(index)), 0, 100).round(1)
        distance = HEIGHT_CM - fill / 100 * (HEIGHT_CM - DEAD_ZONE_CM)
        frames.append(
            pd.DataFrame(
                {
                    "bin_id": f"SYN-{b:03d}",
                    "ts": index,
                    "last_ts": index,
                    "fill": fill,
                    "temp": 20 + 6 * np.sin((hour - 9) / 24 * 2 * np.pi) + rng.normal(0, 0.8, len(index)),
                    "battery": 4.15 - np.linspace(0, 0.35, len(index)) + rng.normal(0, 0.005, len(index)),
                    "distance_min": distance,
                    "distance_max": distance,
                    "simulated": True,
                }
            )
        )
    return pd.concat(frames, ignore_index=True)

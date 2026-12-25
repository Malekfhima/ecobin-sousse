"""Lecture de MongoDB. Le service ne modifie jamais la base : c'est le backend qui enregistre."""
from datetime import UTC, datetime, timedelta

import pandas as pd
from pymongo import MongoClient
from pymongo.database import Database

from .config import Settings

HOURLY_COLUMNS = ["bin_id", "ts", "last_ts", "fill", "temp", "battery", "distance_min", "distance_max", "simulated"]
BIN_COLUMNS = ["bin_id", "fill", "status", "height_cm", "last_seen", "emptied_at"]


def connect(settings: Settings) -> Database:
    client = MongoClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000, tz_aware=True)
    return client[settings.mongodb_db]


def load_bins(db: Database) -> pd.DataFrame:
    docs = db["bins"].find(
        {}, {"_id": 0, "bin_id": 1, "fill_pct": 1, "status": 1, "height_cm": 1, "last_seen": 1, "emptied_at": 1}
    )
    bins = pd.DataFrame(list(docs)).rename(columns={"fill_pct": "fill"}).reindex(columns=BIN_COLUMNS)
    for col in ("last_seen", "emptied_at"):
        bins[col] = pd.to_datetime(bins[col], utc=True)
    return bins


def load_hourly(db: Database, days: int, include_simulated: bool) -> pd.DataFrame:
    """Une ligne par bac et par heure, agregee par MongoDB pour ne pas transferer chaque mesure."""
    match: dict = {"timestamp": {"$gte": datetime.now(UTC) - timedelta(days=days)}}
    if not include_simulated:
        match["meta.simulated"] = {"$ne": True}
    rows = db["measurements"].aggregate(
        [
            {"$match": match},
            {"$sort": {"timestamp": 1}},
            {
                "$group": {
                    "_id": {"bin": "$meta.bin_id", "ts": {"$dateTrunc": {"date": "$timestamp", "unit": "hour"}},
                            "simulated": {"$eq": ["$meta.simulated", True]}},
                    "last_ts": {"$last": "$timestamp"},
                    "fill": {"$last": "$fill_pct"},
                    "temp": {"$max": "$temp_c"},
                    "battery": {"$last": "$battery_v"},
                    "distance_min": {"$min": "$distance_cm"},
                    "distance_max": {"$max": "$distance_cm"},
                }
            },
            {"$set": {"bin_id": "$_id.bin", "ts": "$_id.ts", "simulated": "$_id.simulated"}},
            {"$unset": "_id"},
        ],
        allowDiskUse=True,
    )
    df = pd.DataFrame(list(rows)).reindex(columns=HOURLY_COLUMNS)
    for col in ("ts", "last_ts"):
        df[col] = pd.to_datetime(df[col], utc=True)
    # Dans une meme heure, une vraie mesure remplace la mesure simulee.
    df = df.sort_values(["bin_id", "ts", "simulated"], ignore_index=True)
    return df.drop_duplicates(["bin_id", "ts"], ignore_index=True)


def latest_measurement(bins: pd.DataFrame, hourly: pd.DataFrame) -> pd.Series:
    """Derniere mesure connue de chaque bac, historique simule compris."""
    if hourly.empty:
        return bins["last_seen"]
    seen = bins["bin_id"].map(hourly.groupby("bin_id")["last_ts"].max())
    return pd.concat([bins["last_seen"], pd.to_datetime(seen, utc=True)], axis=1).max(axis=1)

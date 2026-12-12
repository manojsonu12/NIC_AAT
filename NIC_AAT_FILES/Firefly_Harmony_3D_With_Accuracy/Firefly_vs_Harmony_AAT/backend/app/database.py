import sqlite3
from pathlib import Path
import json

DB_PATH = Path(__file__).resolve().parents[1] / "aat_experiments.db"

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS experiments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                function TEXT NOT NULL,
                dimensions INTEGER NOT NULL,
                population INTEGER NOT NULL,
                iterations INTEGER NOT NULL,
                seed INTEGER NOT NULL,
                repeats INTEGER NOT NULL,
                winner TEXT,
                results_json TEXT NOT NULL
            )
        """)
        conn.commit()

def save_experiment(config, winner, results):
    with get_connection() as conn:
        cur = conn.execute("""
            INSERT INTO experiments
            (function, dimensions, population, iterations, seed, repeats, winner, results_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            config["function"], config["dimensions"], config["population"],
            config["iterations"], config["seed"], config["repeats"],
            winner, json.dumps(results)
        ))
        conn.commit()
        return cur.lastrowid

def list_experiments(limit=30):
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT id, created_at, function, dimensions, population, iterations, seed, repeats, winner FROM experiments ORDER BY id DESC LIMIT ?",
            (limit,)
        ).fetchall()
        return [dict(row) for row in rows]

def get_experiment(experiment_id):
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM experiments WHERE id = ?", (experiment_id,)).fetchone()
        if not row:
            return None
        item = dict(row)
        item["results"] = json.loads(item.pop("results_json"))
        return item

def csv_for_experiment(experiment_id):
    item = get_experiment(experiment_id)
    if not item:
        return None
    return item

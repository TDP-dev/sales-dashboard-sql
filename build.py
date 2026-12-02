"""Builds the database and updates the numbers on the dashboard.

1. Loads the CSV files in data/ into SQLite (sales.db)
2. Runs every query in sql/queries/
3. Saves the results plus the SQL text to data.js, which the web page reads

Run it from the repo root:  python build.py
No installs needed, it only uses what comes with Python.
"""

import csv
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent
AS_OF = "2026-11-30"  # last day in the sample data. All the "last 12 months" math counts back from here.
TABLES = ["salespeople", "customers", "products", "quotes", "quote_lines", "invoices", "sample_requests"]


def build_database(path=ROOT / "sales.db"):
    if path.exists():
        path.unlink()
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    db.executescript((ROOT / "sql" / "schema.sql").read_text())
    for table in TABLES:
        with open(ROOT / "data" / f"{table}.csv", newline="") as f:
            reader = csv.reader(f)
            columns = next(reader)
            placeholders = ", ".join("?" for _ in columns)
            db.executemany(
                f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({placeholders})", reader
            )
    db.execute("INSERT INTO report_settings (as_of) VALUES (?)", (AS_OF,))
    db.executescript((ROOT / "sql" / "views.sql").read_text())
    db.commit()
    return db


def run_queries(db):
    results = {}
    for file in sorted((ROOT / "sql" / "queries").glob("*.sql")):
        sql = file.read_text().strip()
        rows = [dict(row) for row in db.execute(sql)]
        name = file.stem.split("_", 1)[1]  # "02_monthly_revenue" -> "monthly_revenue"
        results[name] = {"file": f"sql/queries/{file.name}", "sql": sql, "rows": rows}
        print(f"{file.name:32} {len(rows):>3} rows")
    return results


def main():
    db = build_database()
    counts = {t: db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in TABLES}
    payload = {"as_of": AS_OF, "row_counts": counts, "queries": run_queries(db)}
    (ROOT / "data.js").write_text(
        "// Made by build.py. Do not edit by hand.\nwindow.DASHBOARD = "
        + json.dumps(payload, indent=1)
        + ";\n"
    )
    print("Wrote data.js")


if __name__ == "__main__":
    main()

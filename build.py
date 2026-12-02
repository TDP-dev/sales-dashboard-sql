"""Build the database and refresh the dashboard's numbers.

1. Loads the CSV files in data/ into a SQLite database (sales.db).
2. Runs every query in sql/queries/.
3. Saves the results, together with the SQL text, to data.js for the web page to draw.

Run from the repo root:  python build.py
Only the Python standard library is needed.
"""

import csv
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent
AS_OF = "2026-11-30"  # last day of data in the sample files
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

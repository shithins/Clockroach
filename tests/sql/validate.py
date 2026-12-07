#!/usr/bin/env python3
"""Parse the Supabase SQL files with the real PostgreSQL grammar (pglast).

Catches syntax errors before running the migration on a live project.
Requires: python3 -m venv /tmp/pgvenv && /tmp/pgvenv/bin/pip install pglast
"""
import pathlib
import sys

import pglast

ROOT = pathlib.Path(__file__).resolve().parents[2]
FILES = sys.argv[1:] or [
    str(ROOT / "supabase_schema.sql"),
    str(ROOT / "supabase_migrations.sql"),
    str(ROOT / "supabase_security.sql"),
]

failed = False
for name in FILES:
    sql = pathlib.Path(name).read_text()
    try:
        statements = pglast.parse_sql(sql)
        print(f"OK  {name}: {len(statements)} statements")
    except Exception as err:  # noqa: BLE001 - report parser errors verbatim
        failed = True
        print(f"FAIL {name}: {err}")
sys.exit(1 if failed else 0)

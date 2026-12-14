"""Validate migrations and finance views under D1's SQLite statement limits."""
from pathlib import Path
import sqlite3

root=Path(__file__).resolve().parents[1]
db=sqlite3.connect(':memory:')
db.setlimit(sqlite3.SQLITE_LIMIT_COMPOUND_SELECT,5)
db.setlimit(sqlite3.SQLITE_LIMIT_VARIABLE_NUMBER,100)
db.setlimit(sqlite3.SQLITE_LIMIT_FUNCTION_ARG,127)
db.setlimit(sqlite3.SQLITE_LIMIT_COLUMN,100)
db.setlimit(sqlite3.SQLITE_LIMIT_SQL_LENGTH,100000)
files=sorted((root/'cloudflare/interest-worker/migrations').glob('*.sql'))
for file in files:
 try:db.executescript(file.read_text(encoding='utf-8'))
 except sqlite3.Error as error:raise RuntimeError(f'{file.name}: {error}') from error
for name in ['ministry_finance_entries','hs_visible_ledger_entries','donation_gifts']:
 db.execute(f'SELECT COUNT(*) FROM {name}').fetchone()
print(f'Applied {len(files)} migrations and queried consolidated/scoped views with D1 compound SELECT, parameter, column, function and statement limits.')

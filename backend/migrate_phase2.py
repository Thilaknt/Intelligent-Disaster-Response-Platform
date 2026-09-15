import sqlite3
import os

def migrate():
    db_paths = [
        os.path.join(os.path.dirname(__file__), "disaster_response_dev.db"),
        os.path.join(os.path.dirname(__file__), "test_disaster.db")
    ]
    for p in db_paths:
        if not os.path.exists(p):
            continue
        print(f"Migrating {p}...")
        conn = sqlite3.connect(p)
        cursor = conn.cursor()
        tables = [t[0] for t in cursor.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
        if 'assignments' not in tables:
            conn.close()
            continue
        cols = [info[1] for info in cursor.execute('PRAGMA table_info(assignments)').fetchall()]
        print('Existing cols in assignments:', cols)

        new_cols = [
            ('decline_reason', 'TEXT'),
            ('declined_at', 'TIMESTAMP'),
            ('en_route_at', 'TIMESTAMP'),
            ('responding_at', 'TIMESTAMP'),
        ]

        for col_name, col_type in new_cols:
            if col_name not in cols:
                cursor.execute(f"ALTER TABLE assignments ADD COLUMN {col_name} {col_type}")
                print(f"Added {col_name} to assignments in {p}")

        conn.commit()
        conn.close()
        print(f"Migration completed for {p}.")

if __name__ == '__main__':
    migrate()

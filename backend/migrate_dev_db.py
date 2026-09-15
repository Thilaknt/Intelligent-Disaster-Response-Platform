import sqlite3
import os

db_path = "disaster_response_dev.db"
if os.path.exists(db_path):
    conn = sqlite3.connect(db_path)
    c = conn.cursor()

    def add_col_if_missing(table, col, col_type):
        cols = [r[1] for r in c.execute(f"PRAGMA table_info({table})")]
        if col not in cols:
            print(f"Adding {col} to {table}")
            c.execute(f"ALTER TABLE {table} ADD COLUMN {col} {col_type}")

    add_col_if_missing("agencies", "description", "TEXT")
    add_col_if_missing("agencies", "contact_email", "TEXT")
    add_col_if_missing("agencies", "status", "VARCHAR(20) DEFAULT 'ACTIVE'")
    add_col_if_missing("agencies", "is_demo", "BOOLEAN DEFAULT 1")

    add_col_if_missing("users", "password_hash", "TEXT")
    add_col_if_missing("users", "agency_id", "TEXT")

    add_col_if_missing("responders", "designation", "TEXT")
    add_col_if_missing("responders", "availability_status", "VARCHAR(20) DEFAULT 'AVAILABLE'")
    add_col_if_missing("responders", "verification_status", "VARCHAR(20) DEFAULT 'VERIFIED'")
    add_col_if_missing("responders", "operating_radius_km", "FLOAT DEFAULT 15.0")
    add_col_if_missing("responders", "updated_at", "DATETIME")

    add_col_if_missing("assignments", "assigned_by", "TEXT")
    add_col_if_missing("assignments", "arrived_at", "DATETIME")
    add_col_if_missing("assignments", "notes", "TEXT")

    add_col_if_missing("audit_logs", "meta_data", "TEXT")

    conn.commit()
    conn.close()
    print("Migration complete!")

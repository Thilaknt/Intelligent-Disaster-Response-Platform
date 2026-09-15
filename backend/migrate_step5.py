import sqlite3

def migrate():
    conn = sqlite3.connect('disaster_response_dev.db')
    cursor = conn.cursor()
    cols = [info[1] for info in cursor.execute('PRAGMA table_info(incidents)').fetchall()]
    print('Existing cols in incidents:', cols)

    if 'client_incident_id' not in cols:
        cursor.execute("ALTER TABLE incidents ADD COLUMN client_incident_id VARCHAR(64)")
        print('Added client_incident_id')

    if 'ai_analysis_status' not in cols:
        cursor.execute("ALTER TABLE incidents ADD COLUMN ai_analysis_status VARCHAR(32) DEFAULT 'PENDING'")
        print('Added ai_analysis_status')

    if 'ai_analysis_data' not in cols:
        cursor.execute("ALTER TABLE incidents ADD COLUMN ai_analysis_data TEXT")
        print('Added ai_analysis_data')

    conn.commit()
    conn.close()
    print('Migration completed successfully.')

if __name__ == '__main__':
    migrate()

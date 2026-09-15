import sqlite3

def verify():
    conn = sqlite3.connect('disaster_response_dev.db')
    c = conn.cursor()
    print("--- RESPONDERS ---")
    for r in c.execute("SELECT id, name, phone, latitude, longitude, operating_radius_km FROM responders").fetchall():
        print(r)
    print("\n--- AGENCIES ---")
    for a in c.execute("SELECT id, name, contact_phone, latitude, longitude FROM agencies").fetchall():
        print(a)
    print("\n--- ADMIN ---")
    for u in c.execute("SELECT email, phone, role FROM users WHERE role='ADMIN'").fetchall():
        print(u)
    conn.close()

if __name__ == '__main__':
    verify()

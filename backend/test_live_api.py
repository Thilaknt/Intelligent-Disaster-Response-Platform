import urllib.request
import json

def test_api():
    payload = {
        'title': 'Industrial Facility Chemical Fire',
        'incident_type': 'FIRE',
        'description': 'Active structural chemical fire with toxic fumes reported near Industrial Zone Sector 1.',
        'severity': 'P1_CRITICAL',
        'source': 'SOS',
        'location_name': 'Industrial Zone Sector 1, Mangaluru',
        'latitude': 12.9150,
        'longitude': 74.8570
    }

    req = urllib.request.Request(
        'http://localhost:8000/api/incidents',
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )
    try:
        with urllib.request.urlopen(req) as resp:
            inc = json.loads(resp.read().decode('utf-8'))
            print('INCIDENT CREATED:', resp.status, inc['public_incident_id'], inc['title'])
    except Exception as e:
        print('ERROR CREATING INCIDENT:', e)
        return

    # Query notifications
    req_notif = urllib.request.Request('http://localhost:8000/api/notifications')
    with urllib.request.urlopen(req_notif) as resp:
        notifs = json.loads(resp.read().decode('utf-8'))
        print(f'\nTOTAL NOTIFICATIONS: {len(notifs)}')
        for n in notifs[:8]:
            ch = n.get('channel')
            st = n.get('delivery_status')
            ph = n.get('phone_number')
            ti = n.get('title')
            msg = n.get('message', '')[:75]
            clean_ti = ti.encode('ascii', 'replace').decode('ascii')
            clean_msg = msg.encode('ascii', 'replace').decode('ascii')
            print(f"[{ch}] [{st}] To: {ph} | {clean_ti} | {clean_msg}...")

if __name__ == '__main__':
    test_api()

# ResQ AI — AI-Powered Disaster Management & Response Platform (SIH 2026)

ResQ AI is an end-to-end, full-lifecycle disaster response and management platform built for SIH 2026. It seamlessly connects citizens, emergency command centers, response agencies, and field units across all three stages of crisis management: **Before Disaster**, **During Disaster**, and **After Disaster**.

---

## 1. Project Overview
ResQ AI enables zero-friction citizen emergency reporting without login, offers multimodal AI situational awareness via Google Gemini, delivers deterministic GIS spatial matching via PostGIS, enforces human-in-the-loop dispatching, and governs post-disaster damage assessment, relief, and infrastructure recovery.

---

## 2. SIH Problem Statement Mapping
- **Immediate Intake**: Frictionless anonymous emergency reporting (text, voice, image, video).
- **Situational Intelligence**: Multimodal AI triage to prioritize high-severity incidents.
- **Resource & Unit Optimization**: PostGIS spatial queries identifying nearest eligible emergency services within 5 km.
- **Inter-Agency Coordination**: Command Center dashboard with human authorization for dispatching.
- **Early Warning & Risk**: Early warning risk zones, Open-Meteo weather intelligence, and NDMA SACHET CAP integration.
- **Relief & Recovery Governance**: Strict mathematical inventory checks (`distributed` $\le$ `allocated` $\le$ `requested` $\le$ `inventory`) and human-verified damage assessments.

---

## 3. Key Capabilities
- **Anonymous Citizen Intake**: Live device GPS location, voice-to-text, photo/video evidence.
- **Gemini Multimodal Analysis**: AI situational awareness (severity classification, summary, confidence score).
- **Human-Controlled Dispatch**: Deterministic matching with final dispatcher control.
- **Preparedness & Risk Intelligence**: Spatial risk zones, Open-Meteo weather forecasts, read-only NDMA SACHET CAP alerts.
- **Shelters & Pre-Positioned Inventory**: Real-time shelter occupancy tracking and stockpile management.
- **Damage, Relief & Recovery**: AI-assisted damage scoring, human validation, relief distribution, and recovery task tracking.
- **Realtime & Offline Resilience**: WebSocket live updates with REST fallback and IndexedDB offline queueing.

---

## 4. Architecture
```
                                     ┌─────────────────────────┐
                                     │    Citizen / Public     │
                                     │  (No Auth / Anonymous)  │
                                     └────────────┬────────────┘
                                                  │
                                                  ▼
                                     ┌─────────────────────────┐
                                     │   React 19 + Vite UI    │
                                     │   (Offline IndexedDB)   │
                                     └────────────┬────────────┘
                                                  │ REST / WS
                                                  ▼
                                     ┌─────────────────────────┐
                                     │   FastAPI Core Engine   │
                                     └──────┬───────────┬──────┘
                                            │           │
                     ┌──────────────────────┴┐         ┌┴──────────────────────┐
                     ▼                       ▼         ▼                       ▼
           ┌───────────────────┐    ┌────────────────┐┌────────────────┐┌──────────────┐
           │ PostgreSQL/PostGIS│    │ Gemini 2.5/Flash││ Open-Meteo API ││ NDMA SACHET  │
           │ (Source of Truth) │    │  (Assistive)   ││ (Weather Feed) ││ (Read-Only)  │
           └───────────────────┘    └────────────────┘└────────────────┘└──────────────┘
```

---

## 5. Technology Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons, Leaflet Maps.
- **Backend**: Python 3.13, FastAPI, SQLAlchemy 2.0 ORM, Alembic migrations.
- **Database**: PostgreSQL with PostGIS extension (SQLite fallback supported for local dev).
- **AI Triage**: Google Gemini 2.5 Flash / Pro (Multimodal Image, Voice & Text Analysis).
- **Spatial/GIS**: PostGIS geographic queries, Open-Meteo API, Leaflet GIS visualization.

---

## 6. Frontend Setup
```bash
npm install
npm run dev
```

---

## 7. Backend Setup
```bash
cd backend
python -m venv .venv
# Activate venv:
# Windows: .\.venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
```

---

## 8. Environment Variables
Create `backend/.env`:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/resq_ai
GEMINI_API_KEY=your_gemini_api_key_here
SECRET_KEY=your_jwt_secret_key_here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

---

## 9. Database Setup
```bash
cd backend
python -m app.seed
```

---

## 10. Seed / Demo Data
The seed script initializes clean reference data:
- **5 Official Emergency Services**: `Emergency Service 1` through `Emergency Service 5`.
- **Pre-positioned Resources**: Inflatable rafts, medical kits, satellite phones, water purification units.
- **Evacuation Shelters**: High-capacity community centers and stadium shelters.
- **Risk Zones**: Defined floodplains and landslide risk perimeters.
- *Note*: No fake active emergency incidents exist in the clean demo database.

---

## 11. Running Locally
Start backend:
```bash
cd backend
uvicorn app.main:app --reload --port 8000
```
Start frontend:
```bash
npm run dev
```
Navigate to `http://localhost:5173`.

---

## 12. API Overview
Detailed API inventory is available in [`docs/API_INVENTORY.md`](file:///d:/disaster/docs/API_INVENTORY.md). Key interactive docs:
- OpenAPI / Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

---

## 13. Authentication / RBAC
- **Citizens**: Public / Anonymous access for reporting incidents and viewing status.
- **Responders**: Role `RESPONDER` — restricted to viewing and managing assigned dispatches.
- **Agencies**: Role `AGENCY_ADMIN` — restricted to managing agency resources and assigned incidents.
- **Admins**: Role `ADMIN` — full access for dispatching, risk management, relief approval, and system governance.

---

## 14. AI Architecture
- **Assistive Role**: Gemini performs incident triage, keyword tag extraction, and damage estimation.
- **Non-Authoritative**: Gemini does **not** calculate spatial distances, invent GPS coordinates, or automatically dispatch responders.
- **Graceful Fallback**: If Gemini fails or `GEMINI_API_KEY` is omitted, emergency incidents persist normally without blocking intake.

---

## 15. GIS Architecture
- **Authoritative Geographic Processing**: Spatial queries executed directly via PostGIS `ST_DWithin` / `ST_Distance`.
- **Responder Matching**: 5 km radius spatial query identifies eligible responder units around an incident location.

---

## 16. Offline Architecture
- **IndexedDB Sync Queue**: Frontend buffers emergency intake requests locally when network drops.
- **Idempotent Reconciliation**: Queue worker re-submits buffered requests upon network restoration with unique idempotency keys to prevent duplicate creation.

---

## 17. Realtime Architecture
- **Database = Source of Truth**: Database transactions commit all state changes.
- **WebSocket = Transport**: `/api/ws/incidents` broadcasts live status events.
- **REST = Reconciliation**: Frontend polls REST endpoints periodically or on WebSocket reconnect to reconcile client state with canonical DB state.

---

## 18. External Integrations
- **Open-Meteo**: Provides live weather data (precipitation, wind, temperature) with fallback to default safety thresholds.
- **NDMA SACHET / CAP**: External official alert feed (**Read-Only**). Internal alerts remain clearly distinguished (`ResQ AI Alert` vs `NDMA External Alert`).

---

## 19. Security Model
- **RBAC & Isolation**: Strict IDOR checks on responder/agency endpoints.
- **Security Headers**: Standard OWASP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`).
- **Privacy Sanitization**: Public APIs redact private responder credentials and telemetry.

---

## 20. Testing
Run the complete backend test suite:
```bash
cd backend
pytest -v
```
Run frontend build verification:
```bash
npm run build
```

---

## 21. Demo Walkthrough
Refer to [`docs/SIH_FINAL_WALKTHROUGH.md`](file:///d:/disaster/docs/SIH_FINAL_WALKTHROUGH.md) for a detailed 5–8 minute presentation script and click-through protocol.

---

## 22. Known Limitations & Prototype Boundaries
- **SMS Notifications**: Configured in `DEMO_QUEUED` mode to prevent unintended cellular charges during evaluation.
- **SACHET Integration**: Strictly **Read-Only** ingest; prototype does not broadcast back to government SACHET infrastructure.
- **Weather API**: Dependent on public Open-Meteo endpoints; degrades gracefully to cached/default data during network outage.

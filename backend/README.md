# ResQ AI — Backend API & Database Foundation

This directory contains the Python FastAPI backend, PostgreSQL + PostGIS ORM database models, Alembic migrations, Redis client connectivity, and Pytest test suite for **ResQ AI** (*AI-Powered Disaster Management & Response Coordination Platform*).

---

## 🛠️ Architecture Stack

- **Framework**: Python 3.13 + FastAPI + Uvicorn
- **ORM & Migrations**: SQLAlchemy 2.0 + GeoAlchemy2 + Alembic
- **Database Engine**: PostgreSQL + PostGIS (with automatic SQLite fallback for lightweight local dev)
- **Validation**: Pydantic v2 + Pydantic Settings
- **Cache / Events**: Redis
- **Test Suite**: Pytest + HTTPX

---

## 🚀 Quick Setup & Local Execution

### 1. Create Virtual Environment & Install Dependencies
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate      # On Windows
# source .venv/bin/activate # On Linux/macOS
pip install -r requirements.txt
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```env
DATABASE_URL=postgresql+psycopg://postgres:password@localhost:5432/disaster_response
REDIS_URL=redis://localhost:6379/0
APP_ENV=development
```

### 3. Seed Development Database
```bash
python -m app.seed
```

### 4. Launch FastAPI Server
```bash
uvicorn app.main:app --reload --port 8000
```
- API Base URL: `http://localhost:8000/api`
- Interactive OpenAPI Docs: `http://localhost:8000/docs`
- ReDoc Documentation: `http://localhost:8000/redoc`

### 5. Run Automated Test Suite
```bash
python -m pytest -v
```

---

## 🛰️ Key API Endpoints

- `GET /api/health` — System & Redis health check
- `GET/POST/PATCH /api/agencies` — Agency management & listings
- `GET /api/agencies/nearby` — PostGIS spatial radius query (`latitude`, `longitude`, `radius_km`)
- `GET/POST/PATCH /api/incidents` — Incident creation & telemetry tracking
- `POST /api/incidents/{id}/media` — Incident media metadata registration
- `GET/POST/PATCH /api/responders` — Professional responder roster & GPS updates
- `GET/POST/PATCH /api/volunteers` — Volunteer registry & availability toggles
- `GET/POST/PATCH /api/assignments` — Incident assignment state machine
- `GET/PATCH /api/resources` — Equipment inventory telemetry
- `GET /api/audit` — System audit logs

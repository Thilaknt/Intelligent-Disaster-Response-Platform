# ResQ AI — Implemented API Inventory

This document details all active FastAPI routes in ResQ AI, organized by functional domain.

---

## 1. Authentication & Users (`/api/auth`, `/api/users`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/api/auth/token` | Public | OAuth2 Password Login (returns JWT Access Token) |
| `GET` | `/api/auth/me` | Authenticated | Get profile details of current user |
| `GET` | `/api/users` | Admin | List all registered system users |
| `POST` | `/api/users` | Admin | Create a new user with role assignment |
| `GET` | `/api/users/{user_id}` | Admin | Get user details by ID |

---

## 2. Emergency Incidents & Triage (`/api/incidents`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/api/incidents` | **Public (Anonymous)** | Report an emergency incident (creates canonical record) |
| `GET` | `/api/incidents` | Public / Admin / Agency | List incidents with optional status/severity filtering |
| `GET` | `/api/incidents/{incident_id}` | Public / Authenticated | Get full details of an incident including media and AI analysis |
| `PATCH` | `/api/incidents/{incident_id}` | Admin / Assigned Agency | Update incident details (e.g., status, severity) |
| `DELETE` | `/api/incidents/{incident_id}` | Admin | Delete an incident record |
| `POST` | `/api/incidents/{incident_id}/media` | **Public (Anonymous)** | Upload photos, audio, or video evidence for an incident |
| `GET` | `/api/incidents/{incident_id}/media` | Public / Authenticated | List all media assets attached to an incident |

---

## 3. Multimodal AI Assistance (`/api/ai`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/api/ai/analyze-incident/{incident_id}` | Public / Authenticated | Trigger Gemini 2.5/Flash multimodal analysis on incident media |
| `GET` | `/api/ai/incident-analysis/{incident_id}` | Public / Authenticated | Retrieve persisted AI triage summary for an incident |

---

## 4. PostGIS GIS & Spatial Eligibility (`/api/gis`, `/api/matching`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/gis/incidents` | Public / Authenticated | Retrieve incidents with GeoJSON geometries |
| `GET` | `/api/gis/nearby-responders` | Admin / Dispatcher | Deterministic PostGIS spatial query for responders within radius |
| `GET` | `/api/matching/eligible-responders/{incident_id}` | Admin / Dispatcher | Return nearby eligible emergency services within 5 km |

---

## 5. Agency & Responder Operations (`/api/agencies`, `/api/responders`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/agencies` | Public / Authenticated | List registered emergency agencies |
| `POST` | `/api/agencies` | Admin | Create a new emergency agency |
| `GET` | `/api/agencies/{agency_id}` | Public / Authenticated | Get agency details |
| `PATCH` | `/api/agencies/{agency_id}` | Admin / Agency Admin | Update agency status and capabilities |
| `GET` | `/api/responders` | Admin / Agency Admin | List active responder units |
| `POST` | `/api/responders` | Admin / Agency Admin | Register a responder unit under an agency |
| `GET` | `/api/responders/me` | Responder | Get profile of logged-in responder |
| `GET` | `/api/responders/{responder_id}` | Admin / Agency Admin | Get responder details |
| `PATCH` | `/api/responders/{responder_id}` | Admin / Responder | Update responder availability/status |
| `POST` | `/api/responders/{responder_id}/location` | Responder | Ingest live GPS location telemetry |
| `GET` | `/api/responders/{responder_id}/locations` | Admin / Agency Admin | Retrieve responder location history |

---

## 6. Human-Controlled Dispatch & Assignments (`/api/assignments`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/assignments` | Admin / Agency / Responder | List dispatch assignments |
| `POST` | `/api/assignments` | **Admin (Human-in-the-Loop)** | Manually assign an eligible responder to an incident |
| `GET` | `/api/assignments/{assignment_id}` | Authenticated | Get assignment details |
| `POST` | `/api/assignments/{assignment_id}/accept` | Assigned Responder | Accept dispatch assignment (`ACCEPTED`) |
| `POST` | `/api/assignments/{assignment_id}/decline` | Assigned Responder | Decline assignment with reason |
| `POST` | `/api/assignments/{assignment_id}/status` | Assigned Responder | Update lifecycle (`EN_ROUTE`, `ARRIVED`, `RESPONDING`, `RESOLVED`) |

---

## 7. Preparedness, Risk & Early Warning (`/api/risk-zones`, `/api/preparedness`, `/api/alerts`, `/api/sachet-cap`, `/api/weather`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/risk-zones` | Public / Authenticated | List defined spatial risk zones |
| `POST` | `/api/risk-zones` | Admin / Risk Manager | Define a new risk zone polygon |
| `GET` | `/api/risk-zones/spatial-check` | Public / Authenticated | Check if coordinates fall inside any risk zone |
| `GET` | `/api/preparedness/plans` | Admin / Risk Manager | List preparedness plans and readiness metrics |
| `POST` | `/api/preparedness/plans` | Admin / Risk Manager | Create a preparedness plan |
| `GET` | `/api/alerts` | Public / Authenticated | List active ResQ AI internal alerts |
| `POST` | `/api/alerts` | Admin / Emergency Authority | Publish an internal emergency alert |
| `GET` | `/api/sachet-cap/external-sachet` | Public / Authenticated | **Read-only** sync of NDMA SACHET / CAP alerts |
| `POST` | `/api/sachet-cap/ingest-cap` | Admin | Manually ingest standard Common Alerting Protocol payload |
| `GET` | `/api/weather/current` | Public / Authenticated | Fetch Open-Meteo weather intelligence for target coordinates |

---

## 8. Shelters & Pre-Positioned Resources (`/api/shelters`, `/api/resources`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/shelters/shelters` | Public / Authenticated | List evacuation shelters with capacity/occupancy |
| `POST` | `/api/shelters/shelters` | Admin | Register a new evacuation shelter |
| `PATCH` | `/api/shelters/shelters/{shelter_id}` | Admin / Shelter Manager | Update shelter occupancy/status |
| `DELETE` | `/api/shelters/shelters/{shelter_id}` | Admin | Remove shelter entry |
| `GET` | `/api/shelters/prepositioned-resources` | Admin / Logistics Manager | List pre-positioned disaster resource stockpiles |
| `POST` | `/api/shelters/prepositioned-resources` | Admin / Logistics Manager | Register pre-positioned inventory items |
| `PATCH` | `/api/shelters/prepositioned-resources/{resource_id}` | Admin / Logistics Manager | Update resource stock levels |
| `DELETE` | `/api/shelters/prepositioned-resources/{resource_id}` | Admin | Delete resource entry |

---

## 9. Damage Assessment (`/api/damage`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/damage/assessments` | Admin / Damage Inspector | List damage assessments |
| `POST` | `/api/damage/assessments` | Admin / Inspector | Create damage assessment |
| `POST` | `/api/damage/assessments/ai-classify` | Admin / Inspector | Gemini-assisted damage severity analysis |
| `POST` | `/api/damage/assessments/{assessment_id}/verify` | **Admin / Verifier** | Human verification & approval of damage assessment |

---

## 10. Relief Operations (`/api/relief`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/relief/requests` | Admin / Relief Coordinator | List relief supply requests |
| `POST` | `/api/relief/requests` | Admin / Field Worker | Submit relief request for an incident |
| `POST` | `/api/relief/requests/{request_id}/approve` | **Admin** | Human approval of relief request |
| `POST` | `/api/relief/requests/{request_id}/allocate` | Admin / Logistics Manager | Allocate inventory stock to approved request |
| `POST` | `/api/relief/requests/{request_id}/distribute` | Admin / Field Distributor | Mark allocated items as distributed |

---

## 11. Recovery Management (`/api/recovery`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/recovery/tasks` | Admin / Recovery Lead | List recovery tasks and overall completion progress |
| `POST` | `/api/recovery/tasks` | Admin / Recovery Lead | Create recovery task |
| `PATCH` | `/api/recovery/tasks/{task_id}` | Admin / Task Assigned Lead | Update recovery task progress percentage |
| `POST` | `/api/recovery/tasks/{task_id}/start` | Task Assigned Lead | Transition task status to `IN_PROGRESS` |
| `POST` | `/api/recovery/tasks/{task_id}/complete` | Task Assigned Lead | Mark task complete (`COMPLETED`) |
| `POST` | `/api/recovery/tasks/{task_id}/block` | Task Assigned Lead | Mark task blocked (`BLOCKED`) |

---

## 12. Operational Analytics, Resilience & System Health (`/api/analytics`, `/api/health`, `/api/audit`, `/api/ws`)

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/analytics/dashboard` | Admin / Command Center | Comprehensive DB-derived operational metrics |
| `GET` | `/api/health` | Public | Component-level system health monitoring |
| `GET` | `/api/audit/logs` | Admin | Audit trail of administrative & operational events |
| `WS` | `/api/ws/incidents` | Public / Authenticated | Real-time WebSocket incident update stream |

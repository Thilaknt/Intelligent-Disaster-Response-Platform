# RESQ AI — SIH 2026 Demonstration Scenario

This scenario outlines the step-by-step narrative for demonstrating ResQ AI during the SIH 2026 evaluation. It covers the full disaster response lifecycle across seven distinct operational scenes.

---

### SCENE 1 — BEFORE DISASTER: Risk Intelligence & Early Warning

**Demonstrated Interfaces:** Admin Command Center $\rightarrow$ Risk Intelligence, Weather & Alerts

- **Step 1:** The Admin open the ResQ AI Admin Command Center (`/admin`).
- **Step 2:** The Admin presents the **Risk Zones** map layer showing high-risk flood basins, fire hazard zones, and landslide-prone quarry areas in Tiptur/Hiriyur, Karnataka.
- **Step 3:** The Admin reviews real-time weather intelligence powered by Open-Meteo API (temperature, precipitation, wind speed, hazard advisory).
- **Step 4:** The Admin shows active **Preparedness Plans** and interactive checklist progress (culvert clearance, suction pump placement, sandbag stockpiling).
- **Step 5:** The Admin presents official **NDMA SACHET CAP v1.2** external alerts feed (Red Alert heavy rainfall warning) alongside internal ResQ AI published alerts, emphasizing that SACHET alerts are read-only and clearly distinguished.
- **Step 6:** The Admin presents **Evacuation Shelters** and **Pre-Positioned Disaster Resources** (dewatering pumps, rescue boats, SCBA units, emergency generators).

---

### SCENE 2 — EMERGENCY INTAKE: Anonymous Citizen Reporting

**Demonstrated Interfaces:** Public Citizen Emergency Intake (`/`)

- **Step 1:** A citizen opens the ResQ AI portal on a mobile/desktop browser. No authentication or login is required.
- **Step 2:** The citizen enters an emergency description (e.g., *"Flash flooding near railway underpass, water level rising rapidly"*).
- **Step 3:** The citizen attaches photo/video evidence or voice recording.
- **Step 4:** The browser captures live device GPS coordinates ($13.2555^\circ\text{N}, 76.4777^\circ\text{E}$).
- **Step 5:** The citizen clicks **Submit SOS Emergency Report**.
- **Step 6:** The incident is assigned a public tracking ID (e.g., `INC-2026-000101`) and persists immediately to the server database.

---

### SCENE 3 — AI & GIS: Multimodal Interpretation & Proximity Eligibility

**Demonstrated Interfaces:** Admin Command Center $\rightarrow$ Dispatch Operations

- **Step 1:** The incident appears instantaneously in the Admin Command Center queue via WebSockets.
- **Step 2:** The Admin inspects the Gemini multimodal AI interpretation (extracting hazard type `FLOOD`, priority `P1_CRITICAL`, casualty count, structural threat, and safety advice).
- **Step 3:** **Key Distinction:** The presenter highlights that Gemini AI is strictly assistive. GIS and PostGIS geodesic spatial math independently calculate responder proximity and enforce the strict 5.0 km operating radius rule.
- **Step 4:** The map highlights eligible emergency service units (Service 1 Fire & Rescue at 3.2 km, Service 2 Medical at 3.3 km) while excluding units beyond 5.0 km.

---

### SCENE 4 — HUMAN DISPATCH & RESPONDER LIFECYCLE

**Demonstrated Interfaces:** Admin Command Center & Responder Portal (`/responder`)

- **Step 1:** The Admin reviews the backend recommendation score ($95\%$) and manually authorizes responder dispatch (Service 1 Fire & Rescue).
- **Step 2:** An in-app dispatch notification and non-blocking DEMO_QUEUED SMS alert are dispatched to the responder.
- **Step 3:** The responder opens the Responder Portal and accepts the dispatch assignment.
- **Step 4:** The responder updates their operational status through the full lifecycle:
  - `ACCEPTED` $\rightarrow$ `EN_ROUTE` $\rightarrow$ `ARRIVED` $\rightarrow$ `RESPONDING` $\rightarrow$ `RESOLVED`
- **Step 5:** Real-time status transitions broadcast via WebSockets to update the Admin Command Center map and citizen status tracker without requiring full page reloads.

---

### SCENE 5 — AFTER DISASTER: Damage Assessment, Relief & Recovery

**Demonstrated Interfaces:** Admin Command Center $\rightarrow$ Recovery & Relief

- **Step 1:** Upon incident resolution, the Admin opens the **Damage & Impact Assessment** section.
- **Step 2:** Gemini vision classifies damage level (`CRITICAL`), estimates structural impact, and displays the mandatory safety disclaimer (`"AI-assisted assessment — requires human verification"`).
- **Step 3:** An authorized human Admin verifies the assessment, locking official impact numbers into the database (`is_human_verified = True`).
- **Step 4:** The Admin reviews **Relief Requests** for affected evacuation shelters.
- **Step 5:** The Admin approves the relief request, allocates supplies directly deducting from pre-positioned inventory stock, and marks items as distributed while enforcing $\text{distributed} \le \text{allocated} \le \text{requested}$.
- **Step 6:** The Admin creates a **Recovery Task** (*"Culvert Reconstruction at Sector 4"*), updates completion progress, and marks the task complete ($100\%$).

---

### SCENE 6 — OPERATIONAL ANALYTICS: Database-Derived Intelligence

**Demonstrated Interfaces:** Admin Command Center $\rightarrow$ Analytics & Resilience

- **Step 1:** The Admin opens the **Analytics & Intelligence** dashboard.
- **Step 2:** Demonstrates live database-derived metrics:
  - Operational incident volume, severity breakdown, and average response/resolution times.
  - Lifecycle milestone timing analytics (Report $\rightarrow$ Assignment $\rightarrow$ Acceptance $\rightarrow$ En Route $\rightarrow$ Arrived $\rightarrow$ Responding $\rightarrow$ Resolved).
  - Agency response performance and completion rates.
  - Shelter occupancy, available capacity ($\ge 0$), and pre-positioned resource utilization %.
  - Relief distribution progress % and recovery task completion %.
  - Provenance badge clearly displaying `"LIVE OPERATIONAL DATABASE"`.

---

### SCENE 7 — RESILIENCE & FAILURE HANDLING: Graceful Degradation

**Demonstrated Interfaces:** Admin Command Center $\rightarrow$ System Health Panel

- **Step 1:** The Admin opens the **System Health** panel.
- **Step 2:** Displays granular health monitoring for Application, Database, Gemini, Weather, SACHET, and WebSocket.
- **Step 3:** Explains fallback behavior:
  - If Gemini fails, incident creation and human dispatch continue unimpeded.
  - If Open-Meteo or SACHET is offline, component health updates to `DEGRADED`, returning cached/fallback advisories while core database and dispatch operations remain `HEALTHY`.
  - Offline IndexedDB queue stores citizen reports when internet is disconnected, auto-synchronizing with duplicate protection when reconnected.

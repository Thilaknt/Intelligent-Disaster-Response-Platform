# ResQ AI — SIH 2026 Final Demo Walkthrough (5–8 Minute Guide)

This guide provides a step-by-step presentation script and click-through protocol for judges during the SIH 2026 hackathon demo.

---

## Pre-Demo Checklist

1. **Backend Server Running**: FastApi active on `http://localhost:8000` (PostgreSQL/PostGIS connected).
2. **Frontend App Running**: Vite dev server or static build running on `http://localhost:5173`.
3. **Clean Demo Database**: Seeded with 5 official Emergency Services (`Emergency Service 1` through `5`), pre-positioned resources, shelters, and risk zones. No fake live emergency incidents present.

---

## Scene-by-Scene Demonstration

### SCENE 1: Before-Disaster Preparedness & Intelligence (1.5 Mins)

#### Action:
1. Navigate to the **ResQ AI Landing Page** and click **Before-Disaster / Risk Intelligence**.
2. Point out the **Risk Zone Map** (e.g., Brahmaputra Flood Plain, Wayanad Landslide Prone Area).
3. View **Weather Intelligence** (Open-Meteo live feed/cache).
4. Display **NDMA SACHET / CAP Alerts** and explain read-only external sync.
5. Click **Shelters & Pre-Positioned Resources** tab to inspect local capacity (e.g., Guwahati Indoor Stadium Shelter) and stock (boats, medical kits, satellite phones).

#### Data to Show:
- Risk Zones rendered on Leaflet/PostGIS GIS map.
- Open-Meteo weather parameters (precipitation, wind, temperature).
- Distinguishable SACHET alerts (Badge: `EXTERNAL - READ ONLY`).
- Shelter capacity (e.g., Total: 500, Occupied: 0, Available: 500) and Pre-positioned Resource Inventory.

#### Verbal Commentary for Judges:
> *"Before a disaster strikes, ResQ AI provides proactive risk intelligence. We integrate Open-Meteo for live weather data and NDMA SACHET CAP feeds for official government alerts. SACHET integration is strictly read-only to ensure government communication integrity. Furthermore, emergency response managers can monitor pre-positioned resource stocks and shelter readiness across high-risk zones."*

#### What NOT to Claim:
- *Do not claim* that internal alerts publish back into government SACHET servers automatically (SACHET is read-only).
- *Do not claim* fake weather values are live if offline (explain fallback gracefully handles connection state).

---

### SCENE 2: Citizen Emergency Intake (No Login Required) (1.5 Mins)

#### Action:
1. Open a new Incognito window or logout to demonstrate **Anonymous Citizen Access**.
2. Click **Report Emergency**.
3. Select emergency type (e.g., `FLOOD`), input text description *"Water level rising rapidly near Sector 4 bridge, people trapped on roof"*, and grant live browser location access.
4. Attach evidence (Image or Voice/Video).
5. Click **Submit Emergency Report**.

#### Data to Show:
- Form validation accepting submission without login prompts.
- Immediate incident creation with canonical ID (`INC-XXXX`).
- Real-time confirmation message and tracking status.

#### Verbal Commentary for Judges:
> *"During an emergency, friction kills. Citizens can report emergencies instantaneously without registration or login. The platform captures location via device GPS and persists the incident immediately into PostgreSQL. Gemini AI assists by interpreting evidence, while core incident creation never blocks even if AI or external APIs fail."*

---

### SCENE 3: AI-Assisted Triage & Deterministic GIS Matching (1 Min)

#### Action:
1. Switch to **Admin Command Center** view.
2. Click on the newly reported incident.
3. Show **Gemini Multimodal Interpretation** (detected severity: `CRITICAL`, summary, confidence).
4. Point to the **Deterministic Nearby Responders** list (PostGIS 5km spatial radius query).

#### Data to Show:
- Gemini analysis card showing suggested severity and tags.
- GIS spatial distance calculation (e.g., `Emergency Service 1 — 1.2 km away`).
- Distance & ETA computed deterministically via PostGIS/Maps API (not Gemini).

#### Verbal Commentary for Judges:
> *"In ResQ AI, AI is assistive, never authoritative. Gemini analyzes incoming multimodal evidence (text, photos, voice) to provide swift situational awareness. However, geographic eligibility, spatial distances, and routing are computed strictly by PostGIS spatial queries. Gemini never invents coordinates or makes autonomous dispatch decisions."*

---

### SCENE 4: Human-Controlled Dispatch & Responder Operations (1.5 Mins)

#### Action:
1. As Admin, review the recommended responder (`Emergency Service 1`).
2. Click **Manually Assign Responder**.
3. Switch to **Agency / Responder Portal** (logged in as `Emergency Service 1`).
4. Show incoming assignment notification.
5. Step through the responder lifecycle:
   - Click **Accept Assignment** (`ACCEPTED`)
   - Click **En Route** (`EN_ROUTE`)
   - Click **Arrived at Scene** (`ARRIVED`)
   - Click **Responding** (`RESPONDING`)
   - Click **Resolve Incident** (`RESOLVED`) with resolution summary.

#### Data to Show:
- Immediate UI updates across Admin & Responder portals powered by WebSockets.
- Lifecycle status transitions recorded with timestamped audit logs.
- Strict authorization enforcing that only assigned responders can modify status.

#### Verbal Commentary for Judges:
> *"ResQ AI enforces human-in-the-loop dispatch. The dispatcher retains full authority to assign responders. Upon assignment, the responder receives a real-time notification via WebSocket (with REST fallback) and progresses the incident through verified operational states: ACCEPTED to EN_ROUTE, ARRIVED, RESPONDING, and RESOLVED."*

---

### SCENE 5: After-Disaster Damage Assessment, Relief & Recovery (1 Min)

#### Action:
1. Navigate to **Damage Assessment & Relief** tab.
2. Select the resolved incident evidence.
3. Run **AI Damage Classification** (suggested severity: `SEVERE_STRUCTURAL_DAMAGE`).
4. Click **Human Verification & Approve Assessment**.
5. Click **Create Relief Request** $\rightarrow$ **Approve Relief Allocation** $\rightarrow$ **Distribute Relief Items** (e.g., 50 Food Kits, 20 Water Cans).
6. View **Recovery Management** and update progress on a recovery task (e.g., "Bridge Debris Clearing" $\rightarrow$ 60% Complete).

#### Data to Show:
- Requirement for human verification before relief allocation.
- Invariant enforcement: `distributed` $\le$ `allocated` $\le$ `requested` $\le$ `available inventory`.
- Live updates to stock levels and database-derived recovery progress.

#### Verbal Commentary for Judges:
> *"Post-disaster recovery requires rigorous resource governance. AI assists damage assessment, but human verification is mandatory before relief funds or supplies are unlocked. Our backend mathematically guarantees that relief distribution never exceeds allocation, and allocation never exceeds pre-positioned stock inventory."*

---

### SCENE 6: Operational Analytics & System Resilience (1 Min)

#### Action:
1. Open **Analytics & Resilience Dashboard**.
2. Review database-derived charts:
   - Incident distribution by category & severity
   - Average response time per agency
   - Shelter capacity utilization & resource consumption
   - Recovery task completion rates
3. Show **System Health & Resilience** section (Component-level status: DB `HEALTHY`, WebSocket `HEALTHY`, Weather `DEGRADED / FALLBACK`, SACHET `HEALTHY`, Gemini `HEALTHY`).

#### Data to Show:
- 100% database-derived analytics (zero hardcoded mock numbers).
- Component health status indicating non-blocking failure isolation.
- Offline queue readiness indicator.

#### Verbal Commentary for Judges:
> *"Finally, our Analytics and Resilience suite gives commanders total operational clarity. All metrics are aggregated dynamically from PostgreSQL. Furthermore, ResQ AI is architected for total disaster resilience: if Gemini, Weather APIs, SACHET, or WebSockets experience outages, the core database, intake, and dispatch capabilities remain 100% operational."*

---

## Important Rules for Presenters

1. **Do NOT claim Gemini handles dispatching**: Always emphasize *Human-Controlled Dispatch*.
2. **Do NOT claim Gemini calculates distances**: PostGIS calculates exact spatial distance.
3. **Do NOT claim live SACHET publishing**: SACHET integration is strictly *Read-Only*.
4. **Do NOT expose passcodes or tokens**: Use pre-configured demo logins in the UI.
5. **Emphasize Resilience**: Highlight offline IndexedDB sync and non-blocking external API fallbacks.

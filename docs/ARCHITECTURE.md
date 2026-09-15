# RESQ AI — System Architecture & Component Design

This document details the high-level system architecture, data flow, component interactions, and technical design for ResQ AI.

---

## 1. High-Level Architecture Diagram

```mermaid
graph TD
    subgraph Client Layer
        CitizenUI["Public Citizen Portal (No Auth / Live GPS)"]
        AdminUI["Admin Command Center (GIS, Dispatch, Analytics)"]
        AgencyUI["Agency Portal (Workload & Inventory)"]
        ResponderUI["Responder Portal (Telemetry & Lifecycle)"]
        OfflineQueue["IndexedDB Local Queue"]
    end

    subgraph API Gateway & Middleware
        FastAPI["FastAPI App (ASGI Server)"]
        RBACGuard["Server-Side RBAC & IDOR Middleware"]
        SecurityHeaders["Security Headers Middleware"]
        RateLimiter["Abuse Rate Limiter"]
    end

    subgraph Core Services
        IncidentService["Incident & Intake Service"]
        DispatchEngine["GIS & Matching Engine"]
        AnalyticsService["Operational Analytics Engine"]
        HealthService["Granular System Health Service"]
        ReliefRecoveryService["Relief & Recovery Manager"]
    end

    subgraph Data & Persistence Layer
        PostgreSQL["SQLite / PostGIS Spatial Database"]
        AuditLogs["Audit Trail & Event Log"]
    end

    subgraph External Integrations & Fallbacks
        GeminiAI["Gemini Multimodal AI (Assistive Vision/NPL)"]
        OpenMeteo["Open-Meteo Weather API (Fallback Telemetry)"]
        SACHET["NDMA SACHET / CAP v1.2 Feed (Read-Only)"]
        WebSocketMgr["WebSocket Manager (Realtime Transport)"]
    end

    CitizenUI -->|REST / JSON| RateLimiter
    AdminUI -->|REST / JSON| RBACGuard
    AgencyUI -->|REST / JSON| RBACGuard
    ResponderUI -->|REST / JSON| RBACGuard
    OfflineQueue -.->|Idempotent Sync| FastAPI

    RateLimiter --> SecurityHeaders
    RBACGuard --> SecurityHeaders
    SecurityHeaders --> FastAPI

    FastAPI --> IncidentService
    FastAPI --> DispatchEngine
    FastAPI --> AnalyticsService
    FastAPI --> HealthService
    FastAPI --> ReliefRecoveryService

    IncidentService --> PostgreSQL
    DispatchEngine --> PostgreSQL
    AnalyticsService --> PostgreSQL
    ReliefRecoveryService --> PostgreSQL
    HealthService --> PostgreSQL

    IncidentService -.->|Assistive Vision/NLP| GeminiAI
    HealthService -.->|Telemetry Check| OpenMeteo
    HealthService -.->|Alert Ingestion| SACHET
    FastAPI -.->|Realtime Events| WebSocketMgr
    PostgreSQL --> AuditLogs
```

---

## 2. Core Subsystems

### 2.1 Emergency Intake & Idempotency Pipeline
- **Anonymous Intake**: Citizens report emergencies with text, voice, photos, or video without registration.
- **Client Incident ID**: Every report carries a client-generated UUID (`client_incident_id`). Server-side idempotency guards ensure double-clicks or offline sync retries return the canonical incident record without duplicating DB entries or notifications.

### 2.2 Spatial & Dispatch Engine
- **Deterministic Math**: Haversine formula and PostGIS spatial queries calculate exact geodesic distances between incidents, services, and responders.
- **5.0 km Operating Radius Rule**: Responders located beyond 5.0 km are strictly excluded from dispatch eligibility.
- **Human Authorization**: Gemini AI does not calculate eligibility or issue dispatch commands. The Admin dispatcher maintains sole authority over dispatch decisions.

### 2.3 Relief & Recovery Inventory Engine
- **Stock Deductions**: Relief allocations directly reduce pre-positioned disaster resource quantities (`PrePositionedResource`).
- **Quantity Constraints**: Enforces $\text{distributed} \le \text{allocated} \le \text{requested}$ and allocation $\le \text{available stock}$.
- **DB Recovery Progress**: Overall recovery progress % is dynamically computed from database records ($\frac{\text{Completed}}{\text{Total}} \times 100\%$).

### 2.4 Resilience & Health Monitoring
- **Granular Health Endpoint** (`GET /api/health`): Monitors `application`, `database`, `gemini`, `weather`, `sachet`, and `websocket`.
- **Failure Isolation**: Optional dependency failures (Gemini, Open-Meteo, SACHET) mark individual component statuses as `DEGRADED` while core `application` and `database` remain `HEALTHY`.

export type ConnectionStatus = 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED';

export interface IncidentCreatedPayload {
  id: string;
  public_incident_id: string;
  title: string;
  type: string;
  severity: string;
  status: string;
  description: string;
  location_name: string;
  location: {
    lat: number;
    lng: number;
  };
  reported_by_user_id: string | null;
  reporter_name: string;
  distance_km?: number;
  capability_match_score?: number;
  eligible_services?: Array<{ id: string; name: string; type: string; phone?: string }>;
  nearby_responders_count?: number;
  nearby_responders?: Array<{ id: string; name: string; role: string; phone?: string; distance_km: number; agency_id: string }>;
  admin_sms?: { phone: string; delivery_status: string; is_demo: boolean };
}

export interface IncidentStatusChangedPayload {
  id: string;
  public_incident_id: string;
  status: string;
  previous_status: string;
}

export interface WebSocketEventHandlers {
  onStatusChange?: (status: ConnectionStatus) => void;
  onIncidentCreated?: (incident: IncidentCreatedPayload) => void;
  onIncidentStatusChanged?: (payload: IncidentStatusChangedPayload) => void;
  onIncidentUpdated?: (incident: any) => void;
  onAssignmentEvent?: (event: string, payload: any) => void;
}

export class RealtimeClient {
  private ws: WebSocket | null = null;
  private url: string;
  private handlers: WebSocketEventHandlers;
  private reconnectAttempts = 0;
  private maxReconnectDelay = 10000;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private isExplicitlyClosed = false;

  constructor(handlers: WebSocketEventHandlers = {}) {
    this.handlers = handlers;

    // Derive WebSocket URL from API base URL
    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
    const wsBase = apiBase.replace(/^http/, 'ws');
    this.url = `${wsBase}/ws`;
  }

  public connect(): void {
    this.isExplicitlyClosed = false;
    this.clearTimers();

    this.handlers.onStatusChange?.('CONNECTING');

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.handlers.onStatusChange?.('CONNECTED');

        // Start ping heartbeat every 30s
        this.pingInterval = setInterval(() => {
          if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send('ping');
          }
        }, 30000);
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.event === 'incident.created' && data.incident) {
            const enrichedIncident: IncidentCreatedPayload = {
              ...data.incident,
              eligible_services: data.eligible_services,
              nearby_responders_count: data.nearby_responders_count,
              nearby_responders: data.nearby_responders,
              admin_sms: data.admin_sms,
            };
            this.handlers.onIncidentCreated?.(enrichedIncident);
          } else if (data.event === 'incident.status_changed' && data.incident) {
            this.handlers.onIncidentStatusChanged?.(data.incident);
          } else if (data.event === 'incident.updated' && data.incident) {
            this.handlers.onIncidentUpdated?.(data.incident);
          } else if (data.event?.startsWith('assignment.') || data.event === 'incident.resolved') {
            this.handlers.onAssignmentEvent?.(data.event, data);
            if (data.incident) {
              this.handlers.onIncidentUpdated?.(data.incident);
            }
          }
        } catch {
          // Ignored non-JSON text frames (e.g. pong)
        }
      };

      this.ws.onclose = () => {
        this.handlers.onStatusChange?.('DISCONNECTED');
        if (!this.isExplicitlyClosed) {
          this.scheduleReconnect();
        }
      };

      this.ws.onerror = () => {
        this.ws?.close();
      };
    } catch (e) {
      console.warn('WebSocket connection initiation failed:', e);
      this.handlers.onStatusChange?.('DISCONNECTED');
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || this.isExplicitlyClosed) return;

    this.reconnectAttempts += 1;
    // Bounded exponential backoff: 1s, 2s, 4s, up to 10s
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts - 1), this.maxReconnectDelay);

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  public disconnect(): void {
    this.isExplicitlyClosed = true;
    this.clearTimers();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.handlers.onStatusChange?.('DISCONNECTED');
  }
}

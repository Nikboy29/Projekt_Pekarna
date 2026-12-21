export type DatabaseStatus = 'connected' | 'disconnected';

export interface HealthResponse {
  status: 'ok' | 'error';
  service: string;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  database: {
    status: DatabaseStatus;
    engine: 'sqlite';
    message: string;
  };
}

export type ConnectionPhase = 'loading' | 'connected' | 'error';

export interface ConnectionState {
  phase: ConnectionPhase;
  data: HealthResponse | null;
  errorMessage: string | null;
}

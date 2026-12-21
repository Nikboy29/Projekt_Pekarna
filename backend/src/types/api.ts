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

export interface ErrorResponse {
  error: string;
  message: string;
}

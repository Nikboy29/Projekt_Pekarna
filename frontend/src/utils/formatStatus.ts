import type { ConnectionPhase, DatabaseStatus } from '../types/health';

export function getServerStatusLabel(phase: ConnectionPhase): string {
  switch (phase) {
    case 'loading':
      return 'Preverjam povezavo...';
    case 'connected':
      return 'Povezano';
    case 'error':
      return 'Nedosegljiv';
  }
}

export function getDatabaseStatusLabel(
  phase: ConnectionPhase,
  dbStatus: DatabaseStatus | undefined,
): string {
  if (phase === 'loading') {
    return 'Preverjam bazo...';
  }
  if (dbStatus === 'connected') {
    return 'Povezana (SQLite)';
  }
  return 'Ni povezana';
}

export function formatTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return date.toLocaleString('sl-SI', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

import { useCallback, useEffect, useState } from 'react';
import { StatusCard } from '../components/StatusCard';
import { fetchHealth } from '../services/api';
import type { ConnectionState } from '../types/health';
import {
  formatTimestamp,
  getDatabaseStatusLabel,
  getServerStatusLabel,
} from '../utils/formatStatus';

const INITIAL_STATE: ConnectionState = {
  phase: 'loading',
  data: null,
  errorMessage: null,
};

async function loadHealthState(): Promise<ConnectionState> {
  try {
    const data = await fetchHealth();
    const dbConnected = data.status === 'ok' && data.database.status === 'connected';
    return {
      phase: dbConnected ? 'connected' : 'error',
      data,
      errorMessage: dbConnected ? null : data.database.message,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Povezava s strežnikom trenutno ni mogoča.';
    return {
      phase: 'error',
      data: null,
      errorMessage: message,
    };
  }
}

export function HomePage() {
  const [state, setState] = useState<ConnectionState>(INITIAL_STATE);

  const checkHealth = useCallback(async () => {
    setState(INITIAL_STATE);
    const nextState = await loadHealthState();
    setState(nextState);
  }, []);

  useEffect(() => {
    let cancelled = false;

    void loadHealthState().then((nextState) => {
      if (!cancelled) {
        setState(nextState);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const databasePhase =
    state.phase === 'loading'
      ? 'loading'
      : state.data?.database.status === 'connected'
        ? 'connected'
        : 'error';

  const serverDescription =
    state.phase === 'loading'
      ? 'Pošiljam zahtevo na /api/health...'
      : state.phase === 'connected' && state.data
        ? `Storitev ${state.data.service} deluje (${state.data.environment}). Zadnje preverjanje: ${formatTimestamp(state.data.timestamp)}.`
        : (state.errorMessage ?? 'Strežnik ni dosegljiv. Preverite, ali backend teče.');

  const databaseDescription =
    state.phase === 'loading'
      ? 'Čakam na odziv podatkovne baze...'
      : (state.data?.database.message ?? 'Stanja podatkovne baze ni bilo mogoče preveriti.');

  return (
    <main className="page">
      <header className="hero">
        <p className="hero__eyebrow">Osnovna postavitev projekta</p>
        <h1 className="hero__title">Pekarna Brglez</h1>
        <p className="hero__subtitle">
          Prva faza razvoja spletne aplikacije za spremljanje zaloge, prodaje in poslovanja pekarne.
        </p>
      </header>

      <section className="status-section" aria-label="Stanje sistema">
        <StatusCard
          title="Strežnik (API)"
          statusLabel={getServerStatusLabel(state.phase)}
          description={serverDescription}
          phase={state.phase}
        />

        <StatusCard
          title="Podatkovna baza"
          statusLabel={getDatabaseStatusLabel(databasePhase, state.data?.database.status)}
          description={databaseDescription}
          phase={databasePhase}
        />
      </section>

      <div className="actions">
        <button
          type="button"
          className="refresh-button"
          onClick={() => void checkHealth()}
          disabled={state.phase === 'loading'}
        >
          {state.phase === 'loading' ? 'Preverjam...' : 'Ponovno preveri povezavo'}
        </button>
      </div>
    </main>
  );
}

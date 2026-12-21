import type { ConnectionPhase } from '../types/health';

export interface StatusCardProps {
  title: string;
  statusLabel: string;
  description: string;
  phase: ConnectionPhase;
}

export function StatusCard({ title, statusLabel, description, phase }: StatusCardProps) {
  return (
    <article className={`status-card status-card--${phase}`} aria-live="polite">
      <div className="status-card__header">
        <h2 className="status-card__title">{title}</h2>
        <span className={`status-badge status-badge--${phase}`}>{statusLabel}</span>
      </div>
      <p className="status-card__description">{description}</p>
    </article>
  );
}

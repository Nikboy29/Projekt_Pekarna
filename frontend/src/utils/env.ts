/**
 * Vrne osnovni URL strežnika.
 * V razvoju je prazen, zato se uporablja Vite proxy (/api -> backend).
 * V produkciji ali aplikaciji Capacitor nastavite VITE_API_URL v okolju.
 */
export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_URL ?? '';
  return raw.trim().replace(/\/+$/, '');
}

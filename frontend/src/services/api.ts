import type { HealthResponse } from '../types/health';
import { getApiBaseUrl } from '../utils/env';

/**
 * Pokliče končno točko GET /api/health na Express strežniku.
 */
export async function fetchHealth(): Promise<HealthResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/health`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Strežnik je vrnil napako (${response.status}).`);
  }

  const data = (await response.json()) as HealthResponse;
  return data;
}

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import type { HealthResponse } from '../src/types/health';

const HEALTH_OK: HealthResponse = {
  status: 'ok',
  service: 'pekarna-brglez-backend',
  environment: 'test',
  timestamp: '2026-12-21T18:00:00.000Z',
  uptimeSeconds: 12,
  database: {
    status: 'connected',
    engine: 'sqlite',
    message: 'Povezava s SQLite bazo deluje.',
  },
};

describe('HomePage (Pekarna Brglez)', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('prikaže naslov in uspešno povezavo s strežnikom ter SQLite bazo', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => HEALTH_OK,
    } as Response);

    render(<App />);

    expect(screen.getByRole('heading', { name: /Pekarna Brglez/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Povezano')).toBeInTheDocument();
    });

    expect(screen.getByText('Povezana (SQLite)')).toBeInTheDocument();
    expect(screen.getByText('Povezava s SQLite bazo deluje.')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/health',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('prikaže napako ob neuspešni povezavi s strežnikom', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Strežnik ni dosegljiv.'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Nedosegljiv')).toBeInTheDocument();
    });

    expect(screen.getByText('Ni povezana')).toBeInTheDocument();
    expect(screen.getByText('Strežnik ni dosegljiv.')).toBeInTheDocument();
  });

  it('prikaže napako, ko strežnik vrne HTTP 503', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({}),
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Nedosegljiv')).toBeInTheDocument();
    });

    expect(screen.getByText('Strežnik je vrnil napako (503).')).toBeInTheDocument();
  });

  it('omogoča ponovno preverjanje povezave prek gumba', async () => {
    const user = userEvent.setup();
    const fetchMock = jest
      .fn()
      .mockRejectedValueOnce(new Error('Začasna napaka.'))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => HEALTH_OK,
      } as Response);

    global.fetch = fetchMock;

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Nedosegljiv')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Ponovno preveri povezavo/i }));

    await waitFor(() => {
      expect(screen.getByText('Povezano')).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

import type { NextFunction, Request, Response } from 'express';
import type { ErrorResponse } from '../types/api';

export function notFoundHandler(req: Request, res: Response): void {
  const body: ErrorResponse = {
    error: 'NOT_FOUND',
    message: `Pot '${req.originalUrl}' ne obstaja.`,
  };
  res.status(404).json(body);
}

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  console.error('Strežniška napaka:', err.message);

  const body: ErrorResponse = {
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Prišlo je do nepričakovane napake na strežniku.',
  };
  res.status(500).json(body);
}

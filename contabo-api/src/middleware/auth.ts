import { Request, Response, NextFunction } from 'express';

// Simple API key authentication
// 4DNA passes this key in X-API-Key header
// Set API_SECRET_KEY in .env

const API_SECRET_KEY = process.env.API_SECRET_KEY || '';

export function requireApiKey(req: Request, res: Response, next: NextFunction): void {
  // Skip auth in development if no key is set
  if (!API_SECRET_KEY || process.env.NODE_ENV === 'development') {
    next();
    return;
  }

  const key = req.headers['x-api-key'] as string;

  if (!key || key !== API_SECRET_KEY) {
    res.status(401).json({ error: 'Invalid or missing API key' });
    return;
  }

  next();
}

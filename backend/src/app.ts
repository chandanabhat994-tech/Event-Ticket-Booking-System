import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { DatabaseSync } from 'node:sqlite';
import { UserRepository } from './repositories/userRepository';
import { AuthService } from './services/authService';
import { createAuthRouter } from './routes/authRoutes';

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export function createApp(db: DatabaseSync): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const userRepo = new UserRepository(db);
  const authService = new AuthService(userRepo);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'event-ticket-booking-api' });
  });

  app.use('/api/auth', createAuthRouter(authService));

  // Centralized error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

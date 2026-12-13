import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { UserRepository } from './repositories/userRepository';
import { AuthService } from './services/authService';
import { createAuthRouter } from './routes/authRoutes';
import { EventRepository } from './repositories/eventRepository';
import { EventService } from './services/eventService';
import { createEventRouter } from './routes/eventRoutes';
import { BookingRepository } from './repositories/bookingRepository';
import { BookingService } from './services/bookingService';
import { createBookingRouter } from './routes/bookingRoutes';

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
  const eventRepo = new EventRepository(db);
  const eventService = new EventService(eventRepo);
  const bookingRepo = new BookingRepository(db);
  const bookingService = new BookingService(bookingRepo, eventRepo);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'event-ticket-booking-api' });
  });

  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/events', createEventRouter(eventService, bookingService));
  app.use('/api/bookings', createBookingRouter(bookingService));

  // Serve built frontend SPA when available so the full app works on http://localhost:4000
  const frontendDistDir = path.resolve(process.cwd(), '..', 'frontend', 'dist');
  const frontendIndexHtml = path.join(frontendDistDir, 'index.html');
  if (fs.existsSync(frontendIndexHtml)) {
    app.use(express.static(frontendDistDir));
    app.get(/^(?!\/api).*/, (_req: Request, res: Response) => {
      res.sendFile(frontendIndexHtml);
    });
  } else {
    app.get('/', (_req: Request, res: Response) => {
      res.json({
        service: 'TicketVault API',
        status: 'running',
        health: '/api/health',
        frontend: 'http://localhost:5173',
      });
    });
  }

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

import { Router, Request, Response, NextFunction } from 'express';
import { EventService } from '../services/eventService';
import { BookingService } from '../services/bookingService';
import { AuthenticatedRequest, requireAdmin, requireAuth } from '../middleware/authMiddleware';
import { HttpError } from '../app';

export function parseIdParam(rawId: string | string[] | undefined): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid ID parameter');
  }
  return id;
}

export function createEventRouter(
  eventService: EventService,
  bookingService: BookingService,
): Router {
  const router = Router();

  router.use(requireAuth);

  router.get('/', (_req: Request, res: Response, next: NextFunction) => {
    try {
      const events = eventService.listUpcoming();
      res.json({ events });
    } catch (err) {
      next(err);
    }
  });

  router.get('/search', (req: Request, res: Response, next: NextFunction) => {
    try {
      const events = eventService.search(req.query as Record<string, unknown>);
      res.json({ events });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const event = eventService.create(req.body ?? {});
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseIdParam(req.params.id);
      const event = eventService.update(id, req.body ?? {});
      res.json({ event });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseIdParam(req.params.id);
      eventService.delete(id);
      res.json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/book', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const eventId = parseIdParam(req.params.id);
      const result = bookingService.bookTickets({
        userId: req.user!.userId,
        eventId,
        tickets: req.body?.tickets,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/:id/add-seats',
    requireAdmin,
    (req: Request, res: Response, next: NextFunction) => {
      try {
        const eventId = parseIdParam(req.params.id);
        const event = bookingService.addSeats(eventId, req.body?.seats);
        res.json({ event });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}

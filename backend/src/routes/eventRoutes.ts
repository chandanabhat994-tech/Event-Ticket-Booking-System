import { Router, Request, Response, NextFunction } from 'express';
import { EventService } from '../services/eventService';
import { requireAdmin, requireAuth } from '../middleware/authMiddleware';
import { HttpError } from '../app';

export function parseIdParam(rawId: string): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid ID parameter');
  }
  return id;
}

export function createEventRouter(eventService: EventService): Router {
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

  return router;
}

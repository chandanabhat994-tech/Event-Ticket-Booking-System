import { Router, Response, NextFunction } from 'express';
import { BookingService } from '../services/bookingService';
import { AuthenticatedRequest, requireAuth } from '../middleware/authMiddleware';
import { parseIdParam } from './eventRoutes';

export function createBookingRouter(bookingService: BookingService): Router {
  const router = Router();

  router.use(requireAuth);

  router.get('/me', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const bookings = bookingService.getMyBookings(req.user!.userId);
      res.json({ bookings });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/cancel', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const bookingId = parseIdParam(req.params.id);
      const booking = bookingService.cancelBooking(bookingId, req.user!.userId);
      res.json({ booking });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

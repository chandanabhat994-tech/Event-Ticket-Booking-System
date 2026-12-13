import { HttpError } from '../app';
import { BookingRepository, BookingWithEvent } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';
import { BookingRow, EventRow } from '../types';

export class BookingService {
  constructor(
    private readonly bookingRepo: BookingRepository,
    private readonly eventRepo: EventRepository,
  ) {}

  bookTickets(input: {
    userId: number;
    eventId: number;
    tickets: unknown;
  }): { booking: BookingRow; seats_available: number } {
    const tickets = this.parsePositiveInteger(input.tickets, 'Ticket count');

    return this.bookingRepo.runInTransaction(() => {
      const event = this.eventRepo.findById(input.eventId);
      if (!event) {
        throw new HttpError(404, 'Event not found');
      }

      if (new Date(event.event_date).getTime() <= Date.now()) {
        throw new HttpError(400, 'Cannot book tickets for an event that has already started');
      }

      if (tickets > event.seats_available) {
        throw new HttpError(
          400,
          `Requested ${tickets} ticket(s), but only ${event.seats_available} seat(s) available`,
        );
      }

      const totalPrice = Number((event.ticket_price * tickets).toFixed(2));
      const bookedAt = new Date().toISOString();

      return this.bookingRepo.createBookingAndDecrementSeats({
        userId: input.userId,
        eventId: event.id,
        tickets,
        totalPrice,
        bookedAt,
      });
    });
  }

  addSeats(eventId: number, rawSeats: unknown): EventRow {
    const seats = this.parsePositiveInteger(rawSeats, 'Seats');

    return this.bookingRepo.runInTransaction(() => {
      const event = this.eventRepo.findById(eventId);
      if (!event) {
        throw new HttpError(404, 'Event not found');
      }
      return this.bookingRepo.addSeats(eventId, seats);
    });
  }

  getMyBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepo.findByUserId(userId);
  }

  cancelBooking(bookingId: number, userId: number): BookingRow {
    return this.bookingRepo.runInTransaction(() => {
      const booking = this.bookingRepo.findById(bookingId);
      if (!booking) {
        throw new HttpError(404, 'Booking not found');
      }

      if (booking.user_id !== userId) {
        throw new HttpError(403, 'You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new HttpError(400, 'Booking is already cancelled');
      }

      const event = this.eventRepo.findById(booking.event_id);
      if (!event) {
        throw new HttpError(404, 'Associated event not found');
      }

      if (new Date(event.event_date).getTime() <= Date.now()) {
        throw new HttpError(400, 'Cannot cancel a booking after the event has started');
      }

      return this.bookingRepo.cancelBookingAndRestoreSeats(
        booking.id,
        booking.event_id,
        booking.tickets,
      );
    });
  }

  private parsePositiveInteger(val: unknown, label: string): number {
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 1) {
      throw new HttpError(400, `${label} must be a whole number of at least 1`);
    }
    return val;
  }
}

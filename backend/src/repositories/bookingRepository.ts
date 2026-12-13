import { DatabaseSync } from 'node:sqlite';
import { BookingRow, EventRow } from '../types';

export interface BookingWithEvent extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: number;
}

export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): BookingRow | undefined {
    const stmt = this.db.prepare('SELECT * FROM bookings WHERE id = ?');
    return stmt.get(id) as BookingRow | undefined;
  }

  findByUserId(userId: number): BookingWithEvent[] {
    const stmt = this.db.prepare(
      `SELECT
        b.*,
        e.event_code AS event_code,
        e.name AS event_name,
        e.venue AS venue,
        e.category AS category,
        e.event_date AS event_date,
        e.ticket_price AS ticket_price
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.user_id = ?
       ORDER BY b.booked_at DESC, b.id DESC`,
    );
    return stmt.all(userId) as unknown as BookingWithEvent[];
  }

  runInTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  createBookingAndDecrementSeats(input: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
    bookedAt: string;
  }): { booking: BookingRow; seats_available: number } {
    const now = new Date().toISOString();
    this.db
      .prepare(
        'UPDATE events SET seats_available = seats_available - ?, updated_at = ? WHERE id = ?',
      )
      .run(input.tickets, now, input.eventId);

    const insertRes = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, status, booked_at)
         VALUES (?, ?, ?, ?, 'confirmed', ?)`,
      )
      .run(input.userId, input.eventId, input.tickets, input.totalPrice, input.bookedAt);

    const booking = this.findById(Number(insertRes.lastInsertRowid));
    const event = this.db
      .prepare('SELECT seats_available FROM events WHERE id = ?')
      .get(input.eventId) as Pick<EventRow, 'seats_available'>;

    if (!booking) {
      throw new Error('Failed to retrieve created booking');
    }
    return { booking, seats_available: event.seats_available };
  }

  cancelBookingAndRestoreSeats(bookingId: number, eventId: number, tickets: number): BookingRow {
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?")
      .run(bookingId);

    this.db
      .prepare(
        'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?',
      )
      .run(tickets, now, eventId);

    const updated = this.findById(bookingId);
    if (!updated) {
      throw new Error('Failed to retrieve cancelled booking');
    }
    return updated;
  }

  addSeats(eventId: number, seats: number): EventRow {
    const now = new Date().toISOString();
    this.db
      .prepare(
        'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?',
      )
      .run(seats, now, eventId);

    const updated = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(eventId) as EventRow | undefined;
    if (!updated) {
      throw new Error('Event not found');
    }
    return updated;
  }
}

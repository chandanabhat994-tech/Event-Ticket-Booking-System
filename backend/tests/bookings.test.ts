import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../src/app';
import { createTestDb, TestDbContext } from './helpers/testDb';
import { createAuthenticatedUser } from './helpers/authHelper';

function futureIso(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Bookings & Seats API', () => {
  let ctx: TestDbContext;
  let app: Express;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;
  let upcomingEventId: number;
  let pastEventId: number;

  beforeEach(async () => {
    ctx = createTestDb('bookings-test-');
    app = createApp(ctx.db);

    const admin = await createAuthenticatedUser(app, ctx.db, {
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
    });
    const user1 = await createAuthenticatedUser(app, ctx.db, {
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
    });
    const user2 = await createAuthenticatedUser(app, ctx.db, {
      name: 'Bob',
      email: 'bob@example.com',
      role: 'user',
    });

    adminToken = admin.token;
    userToken = user1.token;
    otherUserToken = user2.token;

    const upcomingRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'UP-100',
        name: 'Future Concert',
        venue: 'Main Arena',
        category: 'concert',
        event_date: futureIso(10),
        ticket_price: 50,
        seats_available: 10,
      });
    upcomingEventId = upcomingRes.body.event.id;

    const pastRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'PAST-100',
        name: 'Old Concert',
        venue: 'Old Arena',
        category: 'concert',
        event_date: pastIso(2),
        ticket_price: 40,
        seats_available: 10,
      });
    pastEventId = pastRes.body.event.id;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates total_price, and decreases seats_available', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        event_id: upcomingEventId,
        tickets: 3,
        total_price: 150,
        status: 'confirmed',
      });
      expect(res.body.booking.booked_at).toBeTypeOf('string');
      expect(res.body.seats_available).toBe(7);

      // Verify persisted seats on GET /api/events
      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      const ev = eventsRes.body.events.find((e: { id: number }) => e.id === upcomingEventId);
      expect(ev.seats_available).toBe(7);
    });

    it('rejects invalid ticket counts (0, negative, decimal, > available) without changing seats', async () => {
      for (const badTickets of [0, -2, 1.5, 11]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
      }

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      const ev = eventsRes.body.events.find((e: { id: number }) => e.id === upcomingEventId);
      expect(ev.seats_available).toBe(10);
    });

    it('rejects booking a past event with 400', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|already started/i);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and rejects non-admin with 403', async () => {
      const userRes = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(userRes.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.event.seats_available).toBe(60);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const meRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.bookings).toHaveLength(1);
      expect(meRes.body.bookings[0]).toMatchObject({
        tickets: 2,
        total_price: 100,
        status: 'confirmed',
        event_name: 'Future Concert',
        event_code: 'UP-100',
      });
    });

    it('allows owner to cancel booking before event starts, restores seats, and prevents double cancel or other user cancel', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      // Another user cannot cancel
      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherCancel.status).toBe(403);

      // Owner cancels
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      // Seats restored back to 10
      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      const ev = eventsRes.body.events.find((e: { id: number }) => e.id === upcomingEventId);
      expect(ev.seats_available).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(secondCancel.status).toBe(400);
    });

    it('rejects booking when all remaining seats are exhausted', async () => {
      const first = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 10 });
      expect(first.status).toBe(201);
      expect(first.body.seats_available).toBe(0);

      const second = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });
      expect(second.status).toBe(400);
      expect(second.body.error).toMatch(/0 seat\(s\) available/i);
    });

    it('rejects cancelling a booking after the event has already started', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      // Move event_date into the past
      ctx.db
        .prepare('UPDATE events SET event_date = ? WHERE id = ?')
        .run(pastIso(1), upcomingEventId);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started/i);
    });
  });
});

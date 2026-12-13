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

describe('Events API (/api/events)', () => {
  let ctx: TestDbContext;
  let app: Express;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestDb('events-test-');
    app = createApp(ctx.db);
    const admin = await createAuthenticatedUser(app, ctx.db, {
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin',
    });
    const user = await createAuthenticatedUser(app, ctx.db, {
      name: 'Regular User',
      email: 'user@example.com',
      role: 'user',
    });
    adminToken = admin.token;
    userToken = user.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Auth & Role Protection', () => {
    it('rejects unauthenticated access to GET /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects non-admin POST /api/events with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          event_code: 'EVT-001',
          name: 'Rock Concert',
          venue: 'Main Arena',
          category: 'concert',
          event_date: futureIso(10),
          ticket_price: 50,
          seats_available: 100,
        });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event and returns 201', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'CON-2026',
          name: 'Synthwave Night',
          venue: 'Grand Hall',
          category: 'concert',
          event_date: futureIso(15),
          ticket_price: 75.5,
          seats_available: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        event_code: 'CON-2026',
        name: 'Synthwave Night',
        venue: 'Grand Hall',
        category: 'concert',
        ticket_price: 75.5,
        seats_available: 200,
      });
      expect(res.body.event.id).toBeTypeOf('number');
    });

    it('rejects duplicate event_code with 409', async () => {
      const payload = {
        event_code: 'UNIQ-01',
        name: 'First Event',
        venue: 'Hall A',
        category: 'conference',
        event_date: futureIso(5),
        ticket_price: 40,
        seats_available: 50,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Second Event' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/event code/i);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events sorted by date ascending', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'PAST-01',
          name: 'Past Event',
          venue: 'Old Hall',
          category: 'theatre',
          event_date: pastIso(2),
          ticket_price: 25,
          seats_available: 10,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'FUT-02',
          name: 'Later Event',
          venue: 'Arena',
          category: 'sports',
          event_date: futureIso(20),
          ticket_price: 100,
          seats_available: 300,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'FUT-01',
          name: 'Sooner Event',
          venue: 'Club',
          category: 'concert',
          event_date: futureIso(5),
          ticket_price: 30,
          seats_available: 80,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].event_code).toBe('FUT-01');
      expect(res.body.events[1].event_code).toBe('FUT-02');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          event_code: 'S-1',
          name: 'Jazz Festival',
          venue: 'Blue Note Arena',
          category: 'concert',
          event_date: futureIso(10),
          ticket_price: 60,
          seats_available: 100,
        },
        {
          event_code: 'S-2',
          name: 'Tech Summit',
          venue: 'Convention Center',
          category: 'conference',
          event_date: futureIso(25),
          ticket_price: 150,
          seats_available: 500,
        },
        {
          event_code: 'S-3',
          name: 'City Marathon',
          venue: 'Downtown Park',
          category: 'sports',
          event_date: futureIso(40),
          ticket_price: 25,
          seats_available: 1000,
        },
      ];

      for (const ev of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(ev);
      }
    });

    it('filters by name, venue, category, date range, and price range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].event_code).toBe('S-1');

      const byVenue = await request(app)
        .get('/api/events/search?venue=convention')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].event_code).toBe('S-2');

      const byCategory = await request(app)
        .get('/api/events/search?category=sports')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].event_code).toBe('S-3');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].event_code).toBe('S-1');

      const byDate = await request(app)
        .get(`/api/events/search?startDate=${futureIso(20)}&endDate=${futureIso(30)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.body.events).toHaveLength(1);
      expect(byDate.body.events[0].event_code).toBe('S-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows admin to update an event and rejects duplicate event_code on another event', async () => {
      const ev1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'E-1',
          name: 'Event One',
          venue: 'Venue 1',
          category: 'concert',
          event_date: futureIso(10),
          ticket_price: 50,
          seats_available: 100,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'E-2',
          name: 'Event Two',
          venue: 'Venue 2',
          category: 'theatre',
          event_date: futureIso(12),
          ticket_price: 70,
          seats_available: 80,
        });

      const id1 = ev1.body.event.id;

      // Updating with another event's code fails with 409
      const conflictRes = await request(app)
        .put(`/api/events/${id1}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ event_code: 'E-2' });
      expect(conflictRes.status).toBe(409);

      // Updating with its own code and new price succeeds
      const okRes = await request(app)
        .put(`/api/events/${id1}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ event_code: 'E-1', ticket_price: 65 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.ticket_price).toBe(65);
    });

    it('allows admin to delete an event and rejects non-admin delete', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'DEL-1',
          name: 'Temp Event',
          venue: 'Venue',
          category: 'concert',
          event_date: futureIso(5),
          ticket_price: 20,
          seats_available: 10,
        });
      const id = created.body.event.id;

      const userDel = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDel.status).toBe(403);

      const adminDel = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDel.status).toBe(200);

      const notFoundDel = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(notFoundDel.status).toBe(404);
    });
  });
});

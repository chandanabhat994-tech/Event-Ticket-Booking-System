import { DatabaseSync } from 'node:sqlite';
import { EventRow } from '../types';

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

export class EventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): EventRow | undefined {
    const stmt = this.db.prepare('SELECT * FROM events WHERE id = ?');
    return stmt.get(id) as EventRow | undefined;
  }

  findByCode(eventCode: string): EventRow | undefined {
    const stmt = this.db.prepare('SELECT * FROM events WHERE event_code = ?');
    return stmt.get(eventCode) as EventRow | undefined;
  }

  findUpcoming(nowIso: string): EventRow[] {
    const stmt = this.db.prepare(
      'SELECT * FROM events WHERE event_date >= ? ORDER BY event_date ASC',
    );
    return stmt.all(nowIso) as unknown as EventRow[];
  }

  search(filters: EventSearchFilters): EventRow[] {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase()}%`);
    }
    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase()}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase());
    }
    if (filters.startDate) {
      conditions.push('event_date >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('event_date <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM events ${whereClause} ORDER BY event_date ASC`;
    const stmt = this.db.prepare(sql);
    return stmt.all(...params) as unknown as EventRow[];
  }

  create(input: {
    event_code: string;
    name: string;
    venue: string;
    category: string;
    event_date: string;
    ticket_price: number;
    seats_available: number;
  }): EventRow {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(
      `INSERT INTO events (
        event_code, name, venue, category, event_date,
        ticket_price, seats_available, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    const result = stmt.run(
      input.event_code,
      input.name,
      input.venue,
      input.category,
      input.event_date,
      input.ticket_price,
      input.seats_available,
      now,
      now,
    );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve created event');
    }
    return created;
  }

  update(
    id: number,
    fields: {
      event_code: string;
      name: string;
      venue: string;
      category: string;
      event_date: string;
      ticket_price: number;
      seats_available: number;
    },
  ): EventRow {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(
      `UPDATE events
       SET event_code = ?, name = ?, venue = ?, category = ?, event_date = ?,
           ticket_price = ?, seats_available = ?, updated_at = ?
       WHERE id = ?`,
    );

    stmt.run(
      fields.event_code,
      fields.name,
      fields.venue,
      fields.category,
      fields.event_date,
      fields.ticket_price,
      fields.seats_available,
      now,
      id,
    );

    const updated = this.findById(id);
    if (!updated) {
      throw new Error('Failed to retrieve updated event');
    }
    return updated;
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM events WHERE id = ?');
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }
}

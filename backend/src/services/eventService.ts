import { HttpError } from '../app';
import { EventRepository, EventSearchFilters } from '../repositories/eventRepository';
import { EventRow } from '../types';

export interface CreateEventInput {
  event_code?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  event_date?: unknown;
  ticket_price?: unknown;
  seats_available?: unknown;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export class EventService {
  constructor(private readonly eventRepo: EventRepository) {}

  listUpcoming(): EventRow[] {
    return this.eventRepo.findUpcoming(new Date().toISOString());
  }

  search(query: Record<string, unknown>): EventRow[] {
    const filters: EventSearchFilters = {};

    if (typeof query.name === 'string' && query.name.trim()) {
      filters.name = query.name.trim();
    }
    if (typeof query.venue === 'string' && query.venue.trim()) {
      filters.venue = query.venue.trim();
    }
    if (typeof query.category === 'string' && query.category.trim()) {
      filters.category = query.category.trim();
    }
    if (typeof query.startDate === 'string' && query.startDate.trim()) {
      filters.startDate = this.parseIsoDate(query.startDate, 'startDate');
    }
    if (typeof query.endDate === 'string' && query.endDate.trim()) {
      filters.endDate = this.parseIsoDate(query.endDate, 'endDate');
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      const min = Number(query.minPrice);
      if (!Number.isFinite(min) || min < 0) {
        throw new HttpError(400, 'minPrice must be a non-negative number');
      }
      filters.minPrice = min;
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      const max = Number(query.maxPrice);
      if (!Number.isFinite(max) || max < 0) {
        throw new HttpError(400, 'maxPrice must be a non-negative number');
      }
      filters.maxPrice = max;
    }

    return this.eventRepo.search(filters);
  }

  create(input: CreateEventInput): EventRow {
    const eventCode = this.requireNonEmptyString(input.event_code, 'Event code');
    const name = this.requireNonEmptyString(input.name, 'Event name');
    const venue = this.requireNonEmptyString(input.venue, 'Venue');
    const category = this.requireNonEmptyString(input.category, 'Category');
    const eventDate = this.parseIsoDate(input.event_date, 'Event date');
    const ticketPrice = this.parseNonNegativeNumber(input.ticket_price, 'Ticket price');
    const seatsAvailable = this.parseNonNegativeInteger(
      input.seats_available,
      'Seats available',
    );

    const existing = this.eventRepo.findByCode(eventCode);
    if (existing) {
      throw new HttpError(409, `Event code "${eventCode}" already exists`);
    }

    return this.eventRepo.create({
      event_code: eventCode,
      name,
      venue,
      category: category.toLowerCase(),
      event_date: eventDate,
      ticket_price: ticketPrice,
      seats_available: seatsAvailable,
    });
  }

  update(id: number, input: UpdateEventInput): EventRow {
    const existing = this.eventRepo.findById(id);
    if (!existing) {
      throw new HttpError(404, 'Event not found');
    }

    const eventCode =
      input.event_code !== undefined
        ? this.requireNonEmptyString(input.event_code, 'Event code')
        : existing.event_code;

    if (eventCode !== existing.event_code) {
      const conflict = this.eventRepo.findByCode(eventCode);
      if (conflict && conflict.id !== id) {
        throw new HttpError(409, `Event code "${eventCode}" already exists`);
      }
    }

    const name =
      input.name !== undefined
        ? this.requireNonEmptyString(input.name, 'Event name')
        : existing.name;
    const venue =
      input.venue !== undefined
        ? this.requireNonEmptyString(input.venue, 'Venue')
        : existing.venue;
    const category =
      input.category !== undefined
        ? this.requireNonEmptyString(input.category, 'Category').toLowerCase()
        : existing.category;
    const eventDate =
      input.event_date !== undefined
        ? this.parseIsoDate(input.event_date, 'Event date')
        : existing.event_date;
    const ticketPrice =
      input.ticket_price !== undefined
        ? this.parseNonNegativeNumber(input.ticket_price, 'Ticket price')
        : existing.ticket_price;
    const seatsAvailable =
      input.seats_available !== undefined
        ? this.parseNonNegativeInteger(input.seats_available, 'Seats available')
        : existing.seats_available;

    return this.eventRepo.update(id, {
      event_code: eventCode,
      name,
      venue,
      category,
      event_date: eventDate,
      ticket_price: ticketPrice,
      seats_available: seatsAvailable,
    });
  }

  delete(id: number): void {
    const deleted = this.eventRepo.delete(id);
    if (!deleted) {
      throw new HttpError(404, 'Event not found');
    }
  }

  private requireNonEmptyString(val: unknown, label: string): string {
    if (typeof val !== 'string' || !val.trim()) {
      throw new HttpError(400, `${label} is required`);
    }
    return val.trim();
  }

  private parseIsoDate(val: unknown, label: string): string {
    if (typeof val !== 'string' || !val.trim()) {
      throw new HttpError(400, `${label} is required`);
    }
    const parsed = new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      throw new HttpError(400, `${label} must be a valid date`);
    }
    return parsed.toISOString();
  }

  private parseNonNegativeNumber(val: unknown, label: string): number {
    const num = typeof val === 'number' ? val : Number(val);
    if (val === undefined || val === null || val === '' || !Number.isFinite(num) || num < 0) {
      throw new HttpError(400, `${label} must be a non-negative number`);
    }
    return num;
  }

  private parseNonNegativeInteger(val: unknown, label: string): number {
    const num = typeof val === 'number' ? val : Number(val);
    if (
      val === undefined ||
      val === null ||
      val === '' ||
      !Number.isInteger(num) ||
      num < 0
    ) {
      throw new HttpError(400, `${label} must be a non-negative whole number`);
    }
    return num;
  }
}

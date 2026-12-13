import { BookingItem, EventItem, EventSearchParams, User } from '../types';

const API_BASE = '/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  register: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getUpcomingEvents: (token: string) =>
    request<{ events: EventItem[] }>('/events', {}, token),

  searchEvents: (token: string, params: EventSearchParams) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== '') {
        query.set(key, val);
      }
    });
    const qs = query.toString();
    return request<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`, {}, token);
  },

  createEvent: (
    token: string,
    payload: {
      event_code: string;
      name: string;
      venue: string;
      category: string;
      event_date: string;
      ticket_price: number;
      seats_available: number;
    },
  ) =>
    request<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  updateEvent: (
    token: string,
    id: number,
    payload: Partial<{
      event_code: string;
      name: string;
      venue: string;
      category: string;
      event_date: string;
      ticket_price: number;
      seats_available: number;
    }>,
  ) =>
    request<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token,
    ),

  deleteEvent: (token: string, id: number) =>
    request<{ message: string }>(`/events/${id}`, { method: 'DELETE' }, token),

  addSeats: (token: string, id: number, seats: number) =>
    request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token,
    ),

  bookTickets: (token: string, eventId: number, tickets: number) =>
    request<{ booking: BookingItem; seats_available: number }>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token,
    ),

  getMyBookings: (token: string) =>
    request<{ bookings: BookingItem[] }>('/bookings/me', {}, token),

  cancelBooking: (token: string, bookingId: number) =>
    request<{ booking: BookingItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token,
    ),
};

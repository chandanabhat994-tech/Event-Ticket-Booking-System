export type UserRole = 'user' | 'admin';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface AuthTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  status: BookingStatus;
  booked_at: string;
}

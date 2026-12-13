import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MyBookings } from '../src/components/MyBookings';
import { AuthProvider } from '../src/context/AuthContext';
import { api } from '../src/api/client';

vi.mock('../src/api/client', () => ({
  api: {
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

function renderWithAuth(ui: React.ReactElement) {
  localStorage.setItem('ticketvault_token', 'fake-jwt');
  localStorage.setItem(
    'ticketvault_user',
    JSON.stringify({
      id: 1,
      name: 'Demo User',
      email: 'demo@ticketvault.com',
      role: 'user',
      created_at: new Date().toISOString(),
    }),
  );
  return render(<AuthProvider>{ui}</AuthProvider>);
}

describe('MyBookings', () => {
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows Cancel and View E-Pass only for confirmed upcoming bookings', async () => {
    vi.mocked(api.getMyBookings).mockResolvedValue({
      bookings: [
        {
          id: 10,
          user_id: 1,
          event_id: 1,
          tickets: 2,
          total_price: 100,
          status: 'confirmed',
          booked_at: new Date().toISOString(),
          event_code: 'EVT-10',
          event_name: 'Upcoming Gala',
          venue: 'Grand Hall',
          category: 'concert',
          event_date: futureDate,
          ticket_price: 50,
        },
        {
          id: 11,
          user_id: 1,
          event_id: 2,
          tickets: 1,
          total_price: 40,
          status: 'cancelled',
          booked_at: new Date().toISOString(),
          event_code: 'EVT-11',
          event_name: 'Cancelled Show',
          venue: 'Small Club',
          category: 'theatre',
          event_date: futureDate,
          ticket_price: 40,
        },
      ],
    });

    renderWithAuth(<MyBookings refreshKey={0} />);

    expect(await screen.findByText('Upcoming Gala')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Show')).toBeInTheDocument();

    expect(screen.getAllByRole('button', { name: /Cancel Booking/i })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /View E-Pass/i })).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /View E-Pass/i }));
    expect(screen.getByRole('dialog', { name: 'Digital Ticket Pass' })).toBeInTheDocument();
  });
});

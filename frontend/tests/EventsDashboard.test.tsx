import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EventsDashboard } from '../src/components/EventsDashboard';
import { AuthProvider } from '../src/context/AuthContext';
import { api } from '../src/api/client';

vi.mock('../src/api/client', () => ({
  api: {
    getUpcomingEvents: vi.fn(),
    searchEvents: vi.fn(),
    bookTickets: vi.fn(),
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

describe('EventsDashboard', () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays upcoming events, disables Sold Out button, and shows urgency badge', async () => {
    vi.mocked(api.getUpcomingEvents).mockResolvedValue({
      events: [
        {
          id: 1,
          event_code: 'CON-01',
          name: 'Rock Night',
          venue: 'Main Arena',
          category: 'concert',
          event_date: futureDate,
          ticket_price: 50,
          seats_available: 5,
          created_at: futureDate,
          updated_at: futureDate,
        },
        {
          id: 2,
          event_code: 'CON-02',
          name: 'Sold Out Show',
          venue: 'Club',
          category: 'concert',
          event_date: futureDate,
          ticket_price: 30,
          seats_available: 0,
          created_at: futureDate,
          updated_at: futureDate,
        },
      ],
    });

    renderWithAuth(<EventsDashboard onBooked={vi.fn()} />);

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Only 5 seats left — Selling fast!')).toBeInTheDocument();

    const soldOutBtn = screen.getByRole('button', { name: 'Sold Out' });
    expect(soldOutBtn).toBeDisabled();
  });

  it('opens the Digital E-Ticket Pass modal after booking tickets', async () => {
    vi.mocked(api.getUpcomingEvents).mockResolvedValue({
      events: [
        {
          id: 1,
          event_code: 'CON-01',
          name: 'Rock Night',
          venue: 'Main Arena',
          category: 'concert',
          event_date: futureDate,
          ticket_price: 50,
          seats_available: 20,
          created_at: futureDate,
          updated_at: futureDate,
        },
      ],
    });

    vi.mocked(api.bookTickets).mockResolvedValue({
      booking: {
        id: 42,
        user_id: 1,
        event_id: 1,
        tickets: 1,
        total_price: 50,
        status: 'confirmed',
        booked_at: new Date().toISOString(),
        event_code: 'CON-01',
        event_name: 'Rock Night',
        venue: 'Main Arena',
        category: 'concert',
        event_date: futureDate,
        ticket_price: 50,
      },
      seats_available: 19,
    });

    const onBooked = vi.fn();
    renderWithAuth(<EventsDashboard onBooked={onBooked} />);

    const bookBtn = await screen.findByRole('button', { name: /Book 1 Ticket/i });
    fireEvent.click(bookBtn);

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Digital Ticket Pass' })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Add to Calendar/i })).toBeInTheDocument();
    expect(onBooked).toHaveBeenCalledTimes(1);
  });
});

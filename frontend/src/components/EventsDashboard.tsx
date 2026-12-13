import React, { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Search, RotateCcw, Ticket, Users } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EventItem, EventSearchParams } from '../types';
import { TicketPassData, TicketPassModal } from './TicketPassModal';

function formatCountdown(isoDate: string): string {
  const diffMs = new Date(isoDate).getTime() - Date.now();
  if (diffMs <= 0) return 'Started';
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return `Starts in ${days}d ${hours}h`;
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `Starts in ${hours}h ${mins}m`;
}

const CATEGORY_COLORS: Record<string, string> = {
  concert: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  conference: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export function EventsDashboard({ onBooked }: { onBooked: () => void }) {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [ticketCounts, setTicketCounts] = useState<Record<number, number>>({});
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [activePass, setActivePass] = useState<TicketPassData | null>(null);

  const [filters, setFilters] = useState<EventSearchParams>({
    name: '',
    venue: '',
    category: '',
    startDate: '',
    endDate: '',
    minPrice: '',
    maxPrice: '',
  });

  const loadUpcoming = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getUpcomingEvents(token);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUpcoming();
  }, [token]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.searchEvents(token, filters);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFilters({
      name: '',
      venue: '',
      category: '',
      startDate: '',
      endDate: '',
      minPrice: '',
      maxPrice: '',
    });
    loadUpcoming();
  };

  const handleBook = async (event: EventItem) => {
    if (!token) return;
    const count = ticketCounts[event.id] ?? 1;
    setBookingId(event.id);
    setError(null);
    setBanner(null);
    try {
      const res = await api.bookTickets(token, event.id, count);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === event.id ? { ...ev, seats_available: res.seats_available } : ev,
        ),
      );
      setBanner(
        `Booked ${count} ticket(s) for "${event.name}" — Total: $${res.booking.total_price.toFixed(2)}`,
      );
      setActivePass({
        bookingId: res.booking.id,
        eventCode: event.event_code,
        eventName: event.name,
        venue: event.venue,
        category: event.category,
        eventDate: event.event_date,
        tickets: res.booking.tickets,
        totalPrice: res.booking.total_price,
        bookedAt: res.booking.booked_at,
        status: res.booking.status,
      });
      onBooked();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setBookingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <form
        onSubmit={handleSearch}
        className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Search className="w-4 h-4 text-indigo-400" />
            Search & Filter Events
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Event name..."
            value={filters.name}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            className="px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <input
            type="text"
            placeholder="Venue..."
            value={filters.venue}
            onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
            className="px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min $"
              value={filters.minPrice}
              onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
              className="w-1/2 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <input
              type="number"
              min="0"
              placeholder="Max $"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
              className="w-1/2 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 whitespace-nowrap">From:</span>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 whitespace-nowrap">To:</span>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      </form>

      {banner && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          {banner}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-slate-400">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/40 border border-slate-800 rounded-2xl text-slate-400">
          No upcoming events match your criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev) => {
            const isPast = new Date(ev.event_date).getTime() <= Date.now();
            const isSoldOut = ev.seats_available <= 0;
            const disabled = isPast || isSoldOut;
            const qty = ticketCounts[ev.id] ?? 1;
            const catClass =
              CATEGORY_COLORS[ev.category.toLowerCase()] ??
              'bg-slate-700/30 text-slate-300 border-slate-600/30';

            return (
              <div
                key={ev.id}
                className="flex flex-col justify-between bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 transition shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full border capitalize ${catClass}`}
                    >
                      {ev.category}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{ev.event_code}</span>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-2">{ev.name}</h3>

                  <div className="space-y-1.5 text-sm text-slate-400 mb-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>{ev.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>{new Date(ev.event_date).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-indigo-300 font-medium">
                      <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span>{formatCountdown(ev.event_date)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-slate-500 shrink-0" />
                      <span
                        className={
                          isSoldOut
                            ? 'text-rose-400 font-medium'
                            : ev.seats_available <= 15
                              ? 'text-amber-400 font-medium'
                              : 'text-emerald-400 font-medium'
                        }
                      >
                        {isSoldOut
                          ? 'Sold Out'
                          : ev.seats_available <= 15
                            ? `Only ${ev.seats_available} seats left — Selling fast!`
                            : `${ev.seats_available} seats available`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400 block">Price per ticket</span>
                      <span className="text-xl font-bold text-white">
                        ${ev.ticket_price.toFixed(2)}
                      </span>
                    </div>

                    {!disabled && (
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-slate-400">Qty</label>
                        <input
                          type="number"
                          min={1}
                          max={ev.seats_available}
                          value={qty}
                          onChange={(e) =>
                            setTicketCounts({
                              ...ticketCounts,
                              [ev.id]: Math.max(
                                1,
                                Math.min(ev.seats_available, Number(e.target.value) || 1),
                              ),
                            })
                          }
                          className="w-16 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white text-center"
                        />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={disabled || bookingId === ev.id}
                    onClick={() => handleBook(ev)}
                    className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition bg-indigo-600 hover:bg-indigo-500 text-white disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Ticket className="w-4 h-4" />
                    {isPast
                      ? 'Event Started'
                      : isSoldOut
                        ? 'Sold Out'
                        : bookingId === ev.id
                          ? 'Booking...'
                          : `Book ${qty} Ticket${qty > 1 ? 's' : ''} ($${(
                              ev.ticket_price * qty
                            ).toFixed(2)})`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TicketPassModal pass={activePass} onClose={() => setActivePass(null)} />
    </div>
  );
}

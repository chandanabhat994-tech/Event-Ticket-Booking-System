import { useEffect, useState } from 'react';
import { Calendar, MapPin, QrCode, Ticket, XCircle } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { BookingItem } from '../types';
import { TicketPassData, TicketPassModal } from './TicketPassModal';

export function MyBookings({ refreshKey }: { refreshKey: number }) {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [activePass, setActivePass] = useState<TicketPassData | null>(null);

  const loadBookings = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMyBookings(token);
      setBookings(res.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [token, refreshKey]);

  const handleCancel = async (id: number) => {
    if (!token) return;
    setCancellingId(id);
    setError(null);
    try {
      const res = await api.cancelBooking(token, id);
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: res.booking.status } : b)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return <div className="text-center py-16 text-slate-400">Loading your bookings...</div>;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-white">My Bookings</h2>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/40 border border-slate-800 rounded-2xl text-slate-400">
          You have not booked any tickets yet.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const eventStarted = new Date(b.event_date).getTime() <= Date.now();
            const canCancel = b.status === 'confirmed' && !eventStarted;

            return (
              <div
                key={b.id}
                className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border uppercase ${
                        b.status === 'confirmed'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{b.event_code}</span>
                  </div>

                  <h3 className="text-lg font-bold text-white">{b.event_name}</h3>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {b.venue}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Event: {new Date(b.event_date).toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Ticket className="w-3.5 h-3.5" />
                      {b.tickets} ticket(s) — ${b.total_price.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Booked at: {new Date(b.booked_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {b.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() =>
                        setActivePass({
                          bookingId: b.id,
                          eventCode: b.event_code,
                          eventName: b.event_name,
                          venue: b.venue,
                          category: b.category,
                          eventDate: b.event_date,
                          tickets: b.tickets,
                          totalPrice: b.total_price,
                          bookedAt: b.booked_at,
                          status: b.status,
                        })
                      }
                      className="px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-sm font-medium flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" />
                      View E-Pass
                    </button>
                  )}

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === b.id}
                      onClick={() => handleCancel(b.id)}
                      className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-sm font-medium flex items-center gap-2 transition cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      {cancellingId === b.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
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

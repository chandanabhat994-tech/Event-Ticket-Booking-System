import React, { useEffect, useState } from 'react';
import { AlertTriangle, Calendar, DollarSign, Plus, Pencil, Trash2, PlusCircle, Users } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EventItem } from '../types';

interface EventFormState {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: string;
  seats_available: string;
}

const EMPTY_FORM: EventFormState = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  event_date: '',
  ticket_price: '',
  seats_available: '',
};

function toLocalDatetimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function AdminPanel() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = async () => {
    if (!token) return;
    try {
      const res = await api.searchEvents(token, {});
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    }
  };

  useEffect(() => {
    loadEvents();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setMessage(null);

    const payload = {
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      event_date: new Date(form.event_date).toISOString(),
      ticket_price: Number(form.ticket_price),
      seats_available: Number(form.seats_available),
    };

    try {
      if (editingId !== null) {
        await api.updateEvent(token, editingId, payload);
        setMessage('Event updated successfully.');
      } else {
        await api.createEvent(token, payload);
        setMessage('Event created successfully.');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    }
  };

  const handleEdit = (ev: EventItem) => {
    setEditingId(ev.id);
    setForm({
      event_code: ev.event_code,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      event_date: toLocalDatetimeInput(ev.event_date),
      ticket_price: String(ev.ticket_price),
      seats_available: String(ev.seats_available),
    });
    setError(null);
    setMessage(null);
  };

  const handleDelete = async (id: number) => {
    if (!token) return;
    setError(null);
    setMessage(null);
    try {
      await api.deleteEvent(token, id);
      setMessage('Event deleted.');
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleAddSeats = async (id: number) => {
    if (!token) return;
    const seats = Number(seatInputs[id] ?? 10);
    setError(null);
    setMessage(null);
    try {
      await api.addSeats(token, id, seats);
      setMessage(`Added ${seats} seats.`);
      setSeatInputs({ ...seatInputs, [id]: '' });
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  const totalEvents = events.length;
  const upcomingEvents = events.filter(
    (ev) => new Date(ev.event_date).getTime() > Date.now(),
  ).length;
  const totalSeats = events.reduce((sum, ev) => sum + ev.seats_available, 0);
  const soldOutCount = events.filter((ev) => ev.seats_available === 0).length;
  const avgPrice =
    totalEvents > 0
      ? events.reduce((sum, ev) => sum + ev.ticket_price, 0) / totalEvents
      : 0;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Total Events</span>
            <Calendar className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">{totalEvents}</div>
          <div className="text-xs text-slate-500 mt-0.5">{upcomingEvents} upcoming</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Available Seats</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">{totalSeats}</div>
          <div className="text-xs text-slate-500 mt-0.5">Across all events</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Sold Out Events</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div
            className={`text-2xl font-bold ${
              soldOutCount > 0 ? 'text-amber-400' : 'text-white'
            }`}
          >
            {soldOutCount}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Needs seat restock</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Avg Ticket Price</span>
            <DollarSign className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white">${avgPrice.toFixed(2)}</div>
          <div className="text-xs text-slate-500 mt-0.5">Catalog average</div>
        </div>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-400" />
            {editingId !== null ? 'Edit Event' : 'Create New Event'}
          </h2>
          {editingId !== null && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {message && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <input
            type="text"
            required
            placeholder="Event Code (e.g. CON-99)"
            value={form.event_code}
            onChange={(e) => setForm({ ...form, event_code: e.target.value })}
            className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500"
          />
          <input
            type="text"
            required
            placeholder="Event Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500"
          />
          <input
            type="text"
            required
            placeholder="Venue"
            value={form.venue}
            onChange={(e) => setForm({ ...form, venue: e.target.value })}
            className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white"
          >
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
          <input
            type="datetime-local"
            required
            value={form.event_date}
            onChange={(e) => setForm({ ...form, event_date: e.target.value })}
            className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white"
          />
          <input
            type="number"
            required
            min="0"
            step="0.01"
            placeholder="Ticket Price ($)"
            value={form.ticket_price}
            onChange={(e) => setForm({ ...form, ticket_price: e.target.value })}
            className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500"
          />
          <input
            type="number"
            required
            min="0"
            placeholder="Seats Available"
            value={form.seats_available}
            onChange={(e) => setForm({ ...form, seats_available: e.target.value })}
            className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500"
          />
          <button
            type="submit"
            className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm transition cursor-pointer"
          >
            {editingId !== null ? 'Update Event' : 'Create Event'}
          </button>
        </form>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-800">
          <h3 className="text-base font-bold text-white">Manage Events & Seat Inventory</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3">Add Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-slate-300">{ev.event_code}</td>
                  <td className="px-4 py-3 font-medium text-white">{ev.name}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs">
                    {new Date(ev.event_date).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-slate-200">${ev.ticket_price.toFixed(2)}</td>
                  <td className="px-4 py-3 font-semibold text-indigo-300">{ev.seats_available}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        placeholder="+10"
                        value={seatInputs[ev.id] ?? ''}
                        onChange={(e) =>
                          setSeatInputs({ ...seatInputs, [ev.id]: e.target.value })
                        }
                        className="w-16 px-2 py-1 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSeats(ev.id)}
                        className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 cursor-pointer"
                        title="Add Seats"
                      >
                        <PlusCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(ev)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        title="Edit Event"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(ev.id)}
                        className="p-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 cursor-pointer"
                        title="Delete Event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

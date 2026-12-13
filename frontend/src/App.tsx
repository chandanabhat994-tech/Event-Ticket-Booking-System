import { useState } from 'react';
import { CalendarDays, LogOut, ShieldCheck, Ticket, UserCheck } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './components/AuthPage';
import { EventsDashboard } from './components/EventsDashboard';
import { MyBookings } from './components/MyBookings';
import { AdminPanel } from './components/AdminPanel';

type Tab = 'events' | 'bookings' | 'admin';

function MainApp() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>('events');
  const [bookingsRefreshKey, setBookingsRefreshKey] = useState(0);

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <Ticket className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">TicketVault</span>
          </div>

          <nav className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('events')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                tab === 'events'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              <span className="hidden sm:inline">Events</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('bookings')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                tab === 'bookings'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span className="hidden sm:inline">My Bookings</span>
            </button>

            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => setTab('admin')}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                  tab === 'admin'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-sm font-medium text-white">{user.name}</span>
              <span className="text-[11px] uppercase tracking-wider text-indigo-400 font-semibold">
                {user.role}
              </span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {tab === 'events' && (
          <EventsDashboard onBooked={() => setBookingsRefreshKey((k) => k + 1)} />
        )}
        {tab === 'bookings' && <MyBookings refreshKey={bookingsRefreshKey} />}
        {tab === 'admin' && user.role === 'admin' && <AdminPanel />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

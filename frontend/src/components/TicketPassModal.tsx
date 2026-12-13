import { Calendar, CalendarPlus, CheckCircle2, MapPin, Printer, QrCode, Ticket, X } from 'lucide-react';

function toIcsTimestamp(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function downloadCalendarInvite(pass: TicketPassData): void {
  const start = toIcsTimestamp(pass.eventDate);
  const endIso = new Date(new Date(pass.eventDate).getTime() + 2 * 60 * 60 * 1000).toISOString();
  const end = toIcsTimestamp(endIso);
  const uid = `booking-${pass.bookingId}-${pass.eventCode}@ticketvault`;

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TicketVault//Event Ticket Booking//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsTimestamp(new Date().toISOString())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${pass.eventName} (${pass.eventCode})`,
    `LOCATION:${pass.venue}`,
    `DESCRIPTION:Tickets: ${pass.tickets} | Total Paid: $${pass.totalPrice.toFixed(2)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${pass.eventCode}-ticket.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface TicketPassData {
  bookingId: number;
  eventCode: string;
  eventName: string;
  venue: string;
  category: string;
  eventDate: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
}

interface TicketPassModalProps {
  pass: TicketPassData | null;
  onClose: () => void;
}

export function TicketPassModal({ pass, onClose }: TicketPassModalProps) {
  if (!pass) return null;

  const refCode = `TV-${String(pass.bookingId).padStart(5, '0')}-${pass.eventCode}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Digital Ticket Pass"
    >
      <div className="w-full max-w-md bg-slate-900 border border-indigo-500/40 rounded-3xl overflow-hidden shadow-2xl">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <Ticket className="w-5 h-5" />
            <span className="font-bold tracking-wide text-sm uppercase">
              TicketVault E-Pass
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pass"
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-mono text-indigo-400">{pass.eventCode}</span>
              <h3 className="text-xl font-bold text-white mt-0.5">{pass.eventName}</h3>
              <span className="inline-block mt-1 text-xs capitalize px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {pass.category}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-white text-slate-950 shrink-0 flex flex-col items-center">
              <QrCode className="w-12 h-12" />
              <span className="text-[9px] font-mono font-bold mt-1">{refCode}</span>
            </div>
          </div>

          <div className="border-t border-dashed border-slate-700 pt-4 space-y-2 text-sm text-slate-300">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>{pass.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>{new Date(pass.eventDate).toLocaleString()}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 text-center">
            <div>
              <span className="text-[11px] text-slate-400 block">Tickets</span>
              <span className="text-base font-bold text-white">{pass.tickets}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">Total Paid</span>
              <span className="text-base font-bold text-emerald-400">
                ${pass.totalPrice.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">Status</span>
              <span className="text-xs font-semibold uppercase inline-flex items-center gap-1 text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {pass.status}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-500">
              Booked {new Date(pass.bookedAt).toLocaleString()}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => downloadCalendarInvite(pass)}
                className="px-3 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-xs font-medium text-indigo-300 flex items-center gap-1.5 cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                Add to Calendar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Pass
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

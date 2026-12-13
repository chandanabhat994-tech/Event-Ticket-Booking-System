import bcrypt from 'bcryptjs';
import { config } from '../config';
import { createDatabase } from './database';
import { UserRepository } from '../repositories/userRepository';
import { EventRepository } from '../repositories/eventRepository';

function daysFromNow(days: number, hour = 19): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

async function seed() {
  const db = createDatabase(config.dbPath);
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  // Seed Admin user
  if (!userRepo.findByEmail('admin@ticketvault.com')) {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    userRepo.create({
      name: 'TicketVault Admin',
      email: 'admin@ticketvault.com',
      passwordHash: adminHash,
      role: 'admin',
    });
    console.log('Seeded admin: admin@ticketvault.com / Admin@123');
  }

  // Seed Demo regular user
  if (!userRepo.findByEmail('demo@ticketvault.com')) {
    const userHash = await bcrypt.hash('Demo@123', 10);
    userRepo.create({
      name: 'Demo Attendee',
      email: 'demo@ticketvault.com',
      passwordHash: userHash,
      role: 'user',
    });
    console.log('Seeded user: demo@ticketvault.com / Demo@123');
  }

  const sampleEvents = [
    {
      event_code: 'CON-2026-01',
      name: 'Neon Horizons Live Tour',
      venue: 'Starlight Amphitheatre',
      category: 'concert',
      event_date: daysFromNow(7, 20),
      ticket_price: 89.0,
      seats_available: 120,
    },
    {
      event_code: 'CONF-2026-02',
      name: 'Cloud & AI Engineering Summit',
      venue: 'Metro Convention Center',
      category: 'conference',
      event_date: daysFromNow(14, 9),
      ticket_price: 199.0,
      seats_available: 250,
    },
    {
      event_code: 'SPT-2026-03',
      name: 'Championship Finals: Titans vs Wolves',
      venue: 'National Sports Arena',
      category: 'sports',
      event_date: daysFromNow(10, 18),
      ticket_price: 65.0,
      seats_available: 45,
    },
    {
      event_code: 'THT-2026-04',
      name: 'The Phantom of Midnight',
      venue: 'Royal Grand Theatre',
      category: 'theatre',
      event_date: daysFromNow(21, 19),
      ticket_price: 110.0,
      seats_available: 30,
    },
    {
      event_code: 'CON-2026-05',
      name: 'Acoustic Sunset Sessions',
      venue: 'Harborfront Pavilion',
      category: 'concert',
      event_date: daysFromNow(30, 17),
      ticket_price: 45.0,
      seats_available: 0,
    },
  ];

  for (const ev of sampleEvents) {
    if (!eventRepo.findByCode(ev.event_code)) {
      eventRepo.create(ev);
      console.log(`Seeded event: ${ev.event_code} — ${ev.name}`);
    }
  }

  db.close();
  console.log('Database seeding complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

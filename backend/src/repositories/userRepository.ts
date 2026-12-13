import { DatabaseSync } from 'node:sqlite';
import { PublicUser, UserRole, UserRow } from '../types';

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    created_at: row.created_at,
  };
}

export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): UserRow | undefined {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?',
    );
    return stmt.get(email) as UserRow | undefined;
  }

  findById(id: number): UserRow | undefined {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?',
    );
    return stmt.get(id) as UserRow | undefined;
  }

  create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role?: UserRole;
  }): PublicUser {
    const createdAt = new Date().toISOString();
    const role: UserRole = input.role ?? 'user';

    const stmt = this.db.prepare(
      `INSERT INTO users (name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    );
    const result = stmt.run(input.name, input.email, input.passwordHash, role, createdAt);
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve created user');
    }
    return toPublicUser(created);
  }
}

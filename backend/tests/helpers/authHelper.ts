import { Express } from 'express';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import { UserRepository } from '../../src/repositories/userRepository';

export async function createAuthenticatedUser(
  app: Express,
  db: DatabaseSync,
  options: { name: string; email: string; password?: string; role?: 'user' | 'admin' },
): Promise<{ token: string; userId: number }> {
  const password = options.password ?? 'password123';
  const role = options.role ?? 'user';

  if (role === 'admin') {
    const userRepo = new UserRepository(db);
    const passwordHash = await bcrypt.hash(password, 10);
    userRepo.create({
      name: options.name,
      email: options.email.toLowerCase(),
      passwordHash,
      role: 'admin',
    });
    const loginRes = await request(app).post('/api/auth/login').send({
      email: options.email,
      password,
    });
    return { token: loginRes.body.token, userId: loginRes.body.user.id };
  }

  const regRes = await request(app).post('/api/auth/register').send({
    name: options.name,
    email: options.email,
    password,
  });
  return { token: regRes.body.token, userId: regRes.body.user.id };
}

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../src/app';
import { createTestDb, TestDbContext } from './helpers/testDb';

describe('Auth API (/api/auth)', () => {
  let ctx: TestDbContext;
  let app: Express;

  beforeEach(() => {
    ctx = createTestDb('auth-test-');
    app = createApp(ctx.db);
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without password hash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user.id).toBeTypeOf('number');
      expect(res.body.user.password_hash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Clone',
        email: 'ALICE@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('rejects invalid input (missing fields, invalid email, short password) with 400', async () => {
      const missingRes = await request(app).post('/api/auth/register').send({
        email: 'alice@example.com',
      });
      expect(missingRes.status).toBe(400);

      const badEmailRes = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'not-an-email',
        password: 'password123',
      });
      expect(badEmailRes.status).toBe(400);

      const shortPassRes = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: '123',
      });
      expect(shortPassRes.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'secretPassword',
      });
    });

    it('logs in an existing user with valid credentials and returns JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'secretPassword',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'user',
      });
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('rejects wrong password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'wrongPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });

    it('rejects unknown email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'secretPassword',
      });

      expect(res.status).toBe(401);
    });

    it('rejects missing email or password with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
      });

      expect(res.status).toBe(400);
    });
  });
});

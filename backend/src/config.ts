import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-ticket-vault-secret-change-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  dbPath: process.env.DB_PATH ?? path.resolve(process.cwd(), 'data', 'ticketvault.db'),
};

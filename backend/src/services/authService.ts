import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { HttpError } from '../app';
import { toPublicUser, UserRepository } from '../repositories/userRepository';
import { AuthTokenPayload, PublicUser } from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(private readonly userRepo: UserRepository) {}

  async register(input: {
    name?: unknown;
    email?: unknown;
    password?: unknown;
  }): Promise<AuthResult> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new HttpError(400, 'Name is required');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new HttpError(400, 'Valid email is required');
    }
    if (password.length < 6) {
      throw new HttpError(400, 'Password must be at least 6 characters long');
    }

    const existing = this.userRepo.findByEmail(email);
    if (existing) {
      throw new HttpError(409, 'A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.userRepo.create({ name, email, passwordHash, role: 'user' });
    const token = this.signToken(user);

    return { token, user };
  }

  async login(input: { email?: unknown; password?: unknown }): Promise<AuthResult> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new HttpError(400, 'Email and password are required');
    }

    const userRow = this.userRepo.findByEmail(email);
    if (!userRow) {
      throw new HttpError(401, 'Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, userRow.password_hash);
    if (!isMatch) {
      throw new HttpError(401, 'Invalid email or password');
    }

    const user = toPublicUser(userRow);
    const token = this.signToken(user);
    return { token, user };
  }

  private signToken(user: PublicUser): string {
    const payload: AuthTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }
}

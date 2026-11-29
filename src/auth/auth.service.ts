import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

interface AccountRecord {
  id: string;
  name: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface SessionRecord {
  tokenHash: string;
  accountId: string;
  expiresAt: string;
}

interface AuthStore {
  accounts: AccountRecord[];
  sessions: SessionRecord[];
}

export interface SafeAccount {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

@Injectable()
export class AuthService {
  private readonly filePath: string;
  private readonly sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;

  constructor(filePath = process.env.AUTH_DB_PATH || resolve(process.cwd(), 'data', 'auth-store.json')) {
    this.filePath = filePath;
    const directory = dirname(filePath);
    if (!existsSync(directory)) mkdirSync(directory, { recursive: true });
    if (!existsSync(filePath)) this.writeStore({ accounts: [], sessions: [] });
  }

  signup(input: { name: string; email: string; password: string }): { account: SafeAccount; token: string } {
    const store = this.readStore();
    const email = input.email.trim().toLowerCase();
    if (store.accounts.some((account) => account.email === email)) {
      throw new ConflictException('An account with this email already exists.');
    }

    const salt = randomBytes(16).toString('hex');
    const account: AccountRecord = {
      id: randomBytes(16).toString('hex'),
      name: input.name.trim(),
      email,
      passwordSalt: salt,
      passwordHash: scryptSync(input.password, salt, 64).toString('hex'),
      createdAt: new Date().toISOString(),
    };
    store.accounts.push(account);
    const token = this.createSession(store, account.id);
    this.writeStore(store);
    return { account: this.toSafeAccount(account), token };
  }

  login(input: { email: string; password: string }): { account: SafeAccount; token: string } {
    const store = this.readStore();
    const email = input.email.trim().toLowerCase();
    const account = store.accounts.find((candidate) => candidate.email === email);
    if (!account) throw new UnauthorizedException('Invalid email or password.');

    const expected = Buffer.from(account.passwordHash, 'hex');
    const actual = scryptSync(input.password, account.passwordSalt, 64);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const token = this.createSession(store, account.id);
    this.writeStore(store);
    return { account: this.toSafeAccount(account), token };
  }

  findAccountByToken(token: string | undefined): SafeAccount {
    if (!token) throw new UnauthorizedException('Please log in to continue.');
    const store = this.readStore();
    const tokenHash = this.hashToken(token);
    const now = Date.now();
    store.sessions = store.sessions.filter((session) => Date.parse(session.expiresAt) > now);
    const session = store.sessions.find((candidate) => candidate.tokenHash === tokenHash);
    if (!session) {
      this.writeStore(store);
      throw new UnauthorizedException('Your session has expired. Please log in again.');
    }
    const account = store.accounts.find((candidate) => candidate.id === session.accountId);
    if (!account) throw new UnauthorizedException('The account for this session no longer exists.');
    return this.toSafeAccount(account);
  }

  logout(token: string | undefined): void {
    if (!token) return;
    const store = this.readStore();
    const tokenHash = this.hashToken(token);
    store.sessions = store.sessions.filter((session) => session.tokenHash !== tokenHash);
    this.writeStore(store);
  }

  private createSession(store: AuthStore, accountId: string): string {
    const token = randomBytes(32).toString('base64url');
    store.sessions = store.sessions.filter((session) => Date.parse(session.expiresAt) > Date.now());
    store.sessions.push({
      tokenHash: this.hashToken(token),
      accountId,
      expiresAt: new Date(Date.now() + this.sessionLifetimeMs).toISOString(),
    });
    return token;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private toSafeAccount(account: AccountRecord): SafeAccount {
    return {
      id: account.id,
      name: account.name,
      email: account.email,
      createdAt: account.createdAt,
    };
  }

  private readStore(): AuthStore {
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<AuthStore>;
      return {
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      };
    } catch {
      return { accounts: [], sessions: [] };
    }
  }

  private writeStore(store: AuthStore): void {
    writeFileSync(this.filePath, JSON.stringify(store, null, 2), { mode: 0o600 });
  }
}

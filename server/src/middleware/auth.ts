import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { queryGet, queryRun } from '../db/database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'quizforge-rust-secret-2026';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

function ensureDefaultUser(): { id: string; email: string; name: string } {
  const existing = queryGet<{ id: string; email: string; name: string }>(
    'SELECT id, email, name FROM users ORDER BY created_at ASC LIMIT 1'
  );
  if (existing) {
    return existing;
  }

  const defaultUser = {
    id: 'default-user',
    name: 'QuizForge User',
    email: 'guest@quizforge.local',
  };

  queryRun(
    `INSERT OR IGNORE INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)`,
    defaultUser.id,
    defaultUser.name,
    defaultUser.email,
    'no-auth'
  );

  return defaultUser;
}

export function generateToken(payload: { id: string; email: string; name: string }): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string; name: string };
      const existing = queryGet<{ id: string; email: string; name: string }>(
        'SELECT id, email, name FROM users WHERE id = ?',
        decoded.id
      );
      if (existing) {
        req.user = existing;
        next();
        return;
      }
    } catch {
      // Ignore invalid/expired token and fall back to default workspace user
    }
  }

  req.user = ensureDefaultUser();
  next();
}

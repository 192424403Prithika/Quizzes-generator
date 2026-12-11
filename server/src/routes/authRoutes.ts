import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { queryGet, queryRun } from '../db/database.js';
import { generateToken, requireAuth, AuthenticatedRequest } from '../middleware/auth.js';

export const authRouter = Router();

// Register new user
authRouter.post('/register', (req: Request, res: Response): void => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password are required.' });
      return;
    }

    const trimmedEmail = email.toLowerCase().trim();
    const existing = queryGet('SELECT id FROM users WHERE email = ?', trimmedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const id = crypto.randomUUID();
    const password_hash = bcrypt.hashSync(password, 10);
    queryRun(`
      INSERT INTO users (id, name, email, password_hash)
      VALUES (?, ?, ?, ?)
    `, id, name.trim(), trimmedEmail, password_hash);

    const token = generateToken({ id, email: trimmedEmail, name: name.trim() });
    res.status(201).json({
      user: { id, name: name.trim(), email: trimmedEmail },
      token,
    });
  } catch (err: any) {
    console.error('[Auth] Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Login
authRouter.post('/login', (req: Request, res: Response): void => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const trimmedEmail = email.toLowerCase().trim();
    const user = queryGet('SELECT * FROM users WHERE email = ?', trimmedEmail) as any;
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const match = bcrypt.compareSync(password, user.password_hash);
    if (!match) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = generateToken({ id: user.id, email: user.email, name: user.name });
    res.json({
      user: { id: user.id, name: user.name, email: user.email },
      token,
    });
  } catch (err: any) {
    console.error('[Auth] Login error:', err);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// Get current user profile
authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const user = queryGet('SELECT id, name, email, created_at FROM users WHERE id = ?', req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch user profile.' });
  }
});

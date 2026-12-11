import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './db/database.js';
import { authRouter } from './routes/authRoutes.js';
import { documentRouter } from './routes/documentRoutes.js';
import { quizRouter } from './routes/quizRoutes.js';
import { analyticsRouter } from './routes/analyticsRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const rawCorsOrigin = (process.env.CORS_ORIGIN || '').trim();
const corsOrigins = rawCorsOrigin && rawCorsOrigin !== '*'
  ? rawCorsOrigin.split(',').map((origin) => origin.trim()).filter(Boolean)
  : [];

app.use(cors({
  origin: corsOrigins.length > 0 ? corsOrigins : '*',
  credentials: corsOrigins.length > 0,
}));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Initialize DB schema
initDatabase();

// Mount API routes
app.use('/api/auth', authRouter);
app.use('/api/documents', documentRouter);
app.use('/api/quizzes', quizRouter);
app.use('/api/analytics', analyticsRouter);

app.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'QuizForge AI Backend', health: '/api/health' });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'QuizForge AI Backend', time: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 QuizForge AI Server running on http://localhost:${PORT}`);
});

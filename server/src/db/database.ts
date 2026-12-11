import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'quizforge.db');
export const db = new DatabaseSync(DB_PATH);

// Enable foreign keys and WAL mode for reliability
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      question_count INTEGER DEFAULT 0,
      parse_status TEXT DEFAULT 'parsed',
      raw_text TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL,
      question_number INTEGER NOT NULL,
      question_text TEXT NOT NULL,
      options TEXT NOT NULL, -- JSON string array
      correct_answer TEXT NOT NULL,
      topic TEXT,
      difficulty TEXT DEFAULT 'Medium',
      explanation TEXT,
      confidence TEXT DEFAULT 'high',
      question_type TEXT DEFAULT 'single_choice',
      answer_source TEXT DEFAULT 'inline',
      answer_confidence TEXT DEFAULT 'high',
      answer_status TEXT DEFAULT 'verified',
      FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quizzes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      document_id TEXT,
      title TEXT NOT NULL,
      quiz_type TEXT DEFAULT 'standard', -- 'standard', 'weak_areas', 'retry_incorrect'
      total_questions INTEGER NOT NULL,
      score INTEGER DEFAULT 0,
      percentage REAL DEFAULT 0,
      correct_count INTEGER DEFAULT 0,
      wrong_count INTEGER DEFAULT 0,
      unanswered_count INTEGER DEFAULT 0,
      time_spent_seconds INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      status TEXT DEFAULT 'in_progress', -- 'in_progress', 'completed'
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_answers (
      id TEXT PRIMARY KEY,
      quiz_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      user_answer TEXT,
      correct_answer TEXT NOT NULL,
      is_correct INTEGER DEFAULT 0,
      is_marked_for_review INTEGER DEFAULT 0,
      FOREIGN KEY(quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
      FOREIGN KEY(question_id) REFERENCES questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS performance (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      quiz_id TEXT NOT NULL,
      topic TEXT NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_answers INTEGER NOT NULL,
      accuracy REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
    );
  `);

  // Ensure uploads directory exists
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // Auto-migrate new columns in existing questions table
  try {
    const columns = (db.prepare('PRAGMA table_info(questions)').all() as any[]).map(c => c.name);
    if (!columns.includes('answer_source')) {
      db.exec("ALTER TABLE questions ADD COLUMN answer_source TEXT DEFAULT 'inline';");
    }
    if (!columns.includes('answer_confidence')) {
      db.exec("ALTER TABLE questions ADD COLUMN answer_confidence TEXT DEFAULT 'high';");
    }
    if (!columns.includes('answer_status')) {
      db.exec("ALTER TABLE questions ADD COLUMN answer_status TEXT DEFAULT 'verified';");
    }
  } catch (err) {
    console.warn('[DB] Migration note:', err);
  }
}

export function queryAll<T = any>(sql: string, ...params: any[]): T[] {
  const stmt = db.prepare(sql);
  return (stmt.all as any)(...params) as T[];
}

export function queryGet<T = any>(sql: string, ...params: any[]): T | undefined {
  const stmt = db.prepare(sql);
  return (stmt.get as any)(...params) as T | undefined;
}

export function queryRun(sql: string, ...params: any[]) {
  const stmt = db.prepare(sql);
  return (stmt.run as any)(...params);
}


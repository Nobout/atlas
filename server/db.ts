import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from './config.js';

export interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
}

export interface PublicUser {
  id: number;
  username: string;
  created_at: string;
}

export interface QuizResultRow {
  id: number;
  user_id: number;
  quiz_id: string;
  score: number;
  total: number;
  percentage: number;
  time_seconds: number;
  mode: 'stopwatch' | 'countdown' | 'unlimited';
  lang: 'fr' | 'en';
  completed_at: string;
}

interface TableColumnInfo {
  name: string;
}

function migrateEmailUsersTableIfNeeded(db: Database.Database): void {
  const columns = db.prepare<[], TableColumnInfo>('PRAGMA table_info(users)').all();
  if (columns.length === 0) {
    return;
  }

  const colNames = new Set(columns.map((c) => c.name));
  if (colNames.has('username') && !colNames.has('email')) {
    return;
  }

  // Safely migrate email/display_name users table back to unique username schema
  db.pragma('foreign_keys = OFF');
  const migrate = db.transaction(() => {
    db.exec(`
      ALTER TABLE users RENAME TO users_email_legacy;

      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      INSERT INTO users (id, username, password_hash, created_at)
      SELECT
        id,
        COALESCE(NULLIF(trim(display_name), ''), 'user_' || id),
        password_hash,
        created_at
      FROM users_email_legacy;

      DROP TABLE users_email_legacy;
    `);
  });

  try {
    migrate();
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

export function createDatabase(dbPath: string = CONFIG.sqlitePath): Database.Database {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);

  // Enforce foreign keys (required in SQLite for ON DELETE CASCADE) and WAL mode
  db.pragma('foreign_keys = ON');
  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }

  migrateEmailUsersTableIfNeeded(db);

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      quiz_id TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      percentage REAL NOT NULL,
      time_seconds INTEGER NOT NULL,
      mode TEXT NOT NULL,
      lang TEXT NOT NULL,
      completed_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_quiz_results_user_completed
      ON quiz_results(user_id, completed_at DESC);

    CREATE INDEX IF NOT EXISTS idx_quiz_results_user_quiz
      ON quiz_results(user_id, quiz_id);
  `);

  return db;
}

export const db = createDatabase();

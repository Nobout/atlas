import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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

const SQLITE_CONSTRAINT_UNIQUE = 2067;

export function isUniqueConstraintError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const record = err as { code?: unknown; errcode?: unknown; message?: unknown };
  if (record.errcode === SQLITE_CONSTRAINT_UNIQUE) {
    return true;
  }
  return (
    record.code === 'ERR_SQLITE_ERROR' &&
    typeof record.message === 'string' &&
    record.message.includes('UNIQUE constraint failed')
  );
}

function runInTransaction(database: DatabaseSync, fn: () => void): void {
  database.exec('BEGIN');
  try {
    fn();
    database.exec('COMMIT');
  } catch (err) {
    try {
      database.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors if SQLite already aborted the transaction
    }
    throw err;
  }
}

function migrateEmailUsersTableIfNeeded(database: DatabaseSync): void {
  const columns = database.prepare('PRAGMA table_info(users)').all();
  if (columns.length === 0) {
    return;
  }

  const colNames = new Set(columns.map((c) => String(c.name)));
  if (colNames.has('username') && !colNames.has('email')) {
    return;
  }

  // Use legacy_alter_table = ON so SQLite does NOT rewrite FKs in quiz_results to the renamed table
  database.exec('PRAGMA foreign_keys = OFF;');
  database.exec('PRAGMA legacy_alter_table = ON;');
  try {
    runInTransaction(database, () => {
      database.exec(`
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
  } finally {
    database.exec('PRAGMA legacy_alter_table = OFF;');
    database.exec('PRAGMA foreign_keys = ON;');
  }
}

function repairQuizResultsForeignKeyIfNeeded(database: DatabaseSync): void {
  const columns = database.prepare('PRAGMA table_info(quiz_results)').all();
  if (columns.length === 0) {
    return;
  }

  const fks = database.prepare('PRAGMA foreign_key_list(quiz_results)').all();
  const firstFk = fks[0];
  const hasValidUsersFk =
    fks.length === 1 &&
    firstFk !== undefined &&
    String(firstFk.table) === 'users' &&
    String(firstFk.on_delete).toUpperCase() === 'CASCADE';

  if (hasValidUsersFk) {
    return;
  }

  // Rebuild quiz_results so its FK points cleanly to users(id) ON DELETE CASCADE
  database.exec('PRAGMA foreign_keys = OFF;');
  try {
    runInTransaction(database, () => {
      database.exec(`
        CREATE TABLE quiz_results_rebuilt (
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

        INSERT INTO quiz_results_rebuilt
          (id, user_id, quiz_id, score, total, percentage, time_seconds, mode, lang, completed_at)
        SELECT
          qr.id, qr.user_id, qr.quiz_id, qr.score, qr.total, qr.percentage,
          qr.time_seconds, qr.mode, qr.lang, qr.completed_at
        FROM quiz_results qr
        INNER JOIN users u ON u.id = qr.user_id;

        DROP TABLE quiz_results;
        ALTER TABLE quiz_results_rebuilt RENAME TO quiz_results;

        CREATE INDEX IF NOT EXISTS idx_quiz_results_user_completed
          ON quiz_results(user_id, completed_at DESC);

        CREATE INDEX IF NOT EXISTS idx_quiz_results_user_quiz
          ON quiz_results(user_id, quiz_id);
      `);
    });
  } finally {
    database.exec('PRAGMA foreign_keys = ON;');
  }
}

export function createDatabase(dbPath: string = CONFIG.sqlitePath): DatabaseSync {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const database = new DatabaseSync(dbPath, {
    enableForeignKeyConstraints: true,
  });

  // Enforce foreign keys (required in SQLite for ON DELETE CASCADE) and WAL mode
  database.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    database.exec('PRAGMA journal_mode = WAL;');
  }

  migrateEmailUsersTableIfNeeded(database);

  database.exec(`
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

  repairQuizResultsForeignKeyIfNeeded(database);

  return database;
}

export const db = createDatabase();

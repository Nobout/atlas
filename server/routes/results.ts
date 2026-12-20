import { Router } from 'express';
import { db } from '../db.js';
import type { QuizResultRow } from '../db.js';
import { requireAuth } from '../middleware.js';
import type { AuthenticatedRequest } from '../middleware.js';
import { validateQuizResultInput } from '../validation.js';

interface BestQuizSummary {
  quiz_id: string;
  best_score: number;
  total: number;
  best_percentage: number;
  best_time_seconds: number;
  best_mode: 'stopwatch' | 'countdown' | 'unlimited';
  attempts: number;
  last_played_at: string;
}

const insertResultStmt = db.prepare(
  `INSERT INTO quiz_results
    (user_id, quiz_id, score, total, percentage, time_seconds, mode, lang, completed_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
);

const selectHistoryStmt = db.prepare(
  `SELECT id, user_id, quiz_id, score, total, percentage, time_seconds, mode, lang, completed_at
   FROM quiz_results
   WHERE user_id = ?
   ORDER BY completed_at DESC, id DESC
   LIMIT ?`
);

const selectAllForUserStmt = db.prepare(
  `SELECT id, user_id, quiz_id, score, total, percentage, time_seconds, mode, lang, completed_at
   FROM quiz_results
   WHERE user_id = ?
   ORDER BY completed_at DESC, id DESC`
);

function mapQuizResultRow(raw: Record<string, unknown>): QuizResultRow {
  return {
    id: Number(raw.id),
    user_id: Number(raw.user_id),
    quiz_id: String(raw.quiz_id),
    score: Number(raw.score),
    total: Number(raw.total),
    percentage: Number(raw.percentage),
    time_seconds: Number(raw.time_seconds),
    mode: raw.mode as QuizResultRow['mode'],
    lang: raw.lang as QuizResultRow['lang'],
    completed_at: String(raw.completed_at),
  };
}

export const resultsRouter = Router();

resultsRouter.use(requireAuth);

resultsRouter.post('/', (req: AuthenticatedRequest, res) => {
  const currentUser = req.user;
  if (!currentUser) {
    res.status(401).json({ error: 'Not authenticated.', code: 'UNAUTHENTICATED' });
    return;
  }

  const validated = validateQuizResultInput(req.body);
  if (!validated.ok) {
    res.status(400).json({ error: validated.message, code: validated.code });
    return;
  }

  const { quiz_id, score, total, percentage, time_seconds, mode, lang } = validated.data;
  const completedAt = new Date().toISOString();

  const info = insertResultStmt.run(
    currentUser.id,
    quiz_id,
    score,
    total,
    percentage,
    time_seconds,
    mode,
    lang,
    completedAt
  );

  const result: QuizResultRow = {
    id: Number(info.lastInsertRowid),
    user_id: currentUser.id,
    quiz_id,
    score,
    total,
    percentage,
    time_seconds,
    mode,
    lang,
    completed_at: completedAt,
  };

  res.status(201).json({ result });
});

resultsRouter.get('/', (req: AuthenticatedRequest, res) => {
  const currentUser = req.user;
  if (!currentUser) {
    res.status(401).json({ error: 'Not authenticated.', code: 'UNAUTHENTICATED' });
    return;
  }

  const history = selectHistoryStmt.all(currentUser.id, 100).map(mapQuizResultRow);
  const allRows = selectAllForUserStmt.all(currentUser.id).map(mapQuizResultRow);

  const bestMap = new Map<string, BestQuizSummary>();
  for (const row of allRows) {
    const existing = bestMap.get(row.quiz_id);
    if (!existing) {
      bestMap.set(row.quiz_id, {
        quiz_id: row.quiz_id,
        best_score: row.score,
        total: row.total,
        best_percentage: row.percentage,
        best_time_seconds: row.time_seconds,
        best_mode: row.mode,
        attempts: 1,
        last_played_at: row.completed_at,
      });
      continue;
    }

    existing.attempts += 1;
    if (row.completed_at > existing.last_played_at) {
      existing.last_played_at = row.completed_at;
    }

    const isBetterScore = row.percentage > existing.best_percentage;
    const isSameScoreFaster =
      row.percentage === existing.best_percentage &&
      row.mode !== 'unlimited' &&
      (existing.best_mode === 'unlimited' || row.time_seconds < existing.best_time_seconds);

    if (isBetterScore || isSameScoreFaster) {
      existing.best_score = row.score;
      existing.total = row.total;
      existing.best_percentage = row.percentage;
      existing.best_time_seconds = row.time_seconds;
      existing.best_mode = row.mode;
    }
  }

  const bestByQuiz = Array.from(bestMap.values()).sort((a, b) =>
    b.last_played_at.localeCompare(a.last_played_at)
  );

  res.status(200).json({
    history,
    bestByQuiz,
    totalGames: allRows.length,
  });
});

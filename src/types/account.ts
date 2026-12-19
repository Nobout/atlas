import type { Language, TimerMode } from './quiz';

export interface UserProfile {
  id: number;
  username: string;
  created_at: string;
}

export interface QuizResultRecord {
  id: number;
  user_id: number;
  quiz_id: string;
  score: number;
  total: number;
  percentage: number;
  time_seconds: number;
  mode: TimerMode;
  lang: Language;
  completed_at: string;
}

export interface BestQuizScore {
  quiz_id: string;
  best_score: number;
  total: number;
  best_percentage: number;
  best_time_seconds: number;
  best_mode: TimerMode;
  attempts: number;
  last_played_at: string;
}

export interface ResultsPayload {
  history: QuizResultRecord[];
  bestByQuiz: BestQuizScore[];
  totalGames: number;
}

export interface SaveResultInput {
  quiz_id: string;
  score: number;
  total: number;
  time_seconds: number;
  mode: TimerMode;
  lang: Language;
}

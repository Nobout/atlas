const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,24}$/;
const QUIZ_ID_REGEX = /^[a-z0-9-]{2,64}$/;
const ALLOWED_MODES = new Set(['stopwatch', 'countdown', 'unlimited']);
const ALLOWED_LANGS = new Set(['fr', 'en']);

export interface ValidatedCredentials {
  username: string;
  password: string;
}

export interface ValidatedQuizResultInput {
  quiz_id: string;
  score: number;
  total: number;
  percentage: number;
  time_seconds: number;
  mode: 'stopwatch' | 'countdown' | 'unlimited';
  lang: 'fr' | 'en';
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string };

export function validateRegisterInput(body: unknown): ValidationResult<ValidatedCredentials> {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, code: 'INVALID_BODY', message: 'Invalid request body.' };
  }
  const { username, password } = body as Record<string, unknown>;

  if (typeof username !== 'string' || !USERNAME_REGEX.test(username.trim())) {
    return {
      ok: false,
      code: 'INVALID_USERNAME',
      message: 'Username must be 3-24 characters (letters, digits, ., _, -).',
    };
  }

  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return {
      ok: false,
      code: 'INVALID_PASSWORD',
      message: 'Password must be between 8 and 128 characters.',
    };
  }

  return {
    ok: true,
    data: {
      username: username.trim(),
      password,
    },
  };
}

export function validateLoginInput(body: unknown): ValidationResult<ValidatedCredentials> {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, code: 'INVALID_BODY', message: 'Invalid request body.' };
  }
  const { username, password } = body as Record<string, unknown>;

  if (typeof username !== 'string' || username.trim().length === 0 || username.trim().length > 64) {
    return { ok: false, code: 'INVALID_CREDENTIALS', message: 'Invalid username or password.' };
  }
  if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
    return { ok: false, code: 'INVALID_CREDENTIALS', message: 'Invalid username or password.' };
  }

  return {
    ok: true,
    data: {
      username: username.trim(),
      password,
    },
  };
}

export function validateDeleteAccountInput(body: unknown): ValidationResult<{ password: string }> {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, code: 'PASSWORD_REQUIRED', message: 'Password confirmation is required.' };
  }
  const { password } = body as Record<string, unknown>;
  if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
    return { ok: false, code: 'PASSWORD_REQUIRED', message: 'Password confirmation is required.' };
  }
  return { ok: true, data: { password } };
}

export function validateQuizResultInput(body: unknown): ValidationResult<ValidatedQuizResultInput> {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, code: 'INVALID_BODY', message: 'Invalid request body.' };
  }
  const record = body as Record<string, unknown>;
  const quizId = record.quiz_id;
  const score = record.score;
  const total = record.total;
  const timeSeconds = record.time_seconds;
  const mode = record.mode;
  const lang = record.lang;

  if (typeof quizId !== 'string' || !QUIZ_ID_REGEX.test(quizId)) {
    return { ok: false, code: 'INVALID_QUIZ_ID', message: 'Invalid quiz_id.' };
  }
  if (typeof total !== 'number' || !Number.isInteger(total) || total <= 0 || total > 1000) {
    return { ok: false, code: 'INVALID_TOTAL', message: 'Invalid total.' };
  }
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 0 || score > total) {
    return { ok: false, code: 'INVALID_SCORE', message: 'Invalid score.' };
  }
  if (
    typeof timeSeconds !== 'number' ||
    !Number.isInteger(timeSeconds) ||
    timeSeconds < 0 ||
    timeSeconds > 86400
  ) {
    return { ok: false, code: 'INVALID_TIME', message: 'Invalid time_seconds.' };
  }
  if (typeof mode !== 'string' || !ALLOWED_MODES.has(mode)) {
    return { ok: false, code: 'INVALID_MODE', message: 'Invalid mode.' };
  }
  if (typeof lang !== 'string' || !ALLOWED_LANGS.has(lang)) {
    return { ok: false, code: 'INVALID_LANG', message: 'Invalid lang.' };
  }

  const percentage = Math.round((score / total) * 1000) / 10;

  return {
    ok: true,
    data: {
      quiz_id: quizId,
      score,
      total,
      percentage,
      time_seconds: timeSeconds,
      mode: mode as 'stopwatch' | 'countdown' | 'unlimited',
      lang: lang as 'fr' | 'en',
    },
  };
}

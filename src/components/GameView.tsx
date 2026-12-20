import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getTerritoriesForQuiz } from '../data/quizzes';
import { normalizeDepartmentCode } from '../engine/normalize';
import { validateTerritoryInput } from '../engine/validator';
import type { UITranslations } from '../i18n/translations';
import type { SaveResultInput, UserProfile } from '../types/account';
import type {
  GameStatus,
  Language,
  QuizConfig,
  Territory,
  TimerMode,
} from '../types/quiz';
import { AnswersTable } from './AnswersTable';
import styles from './GameView.module.css';
import { InteractiveMap } from './InteractiveMap';

interface GameViewProps {
  quiz: QuizConfig;
  language: Language;
  t: UITranslations;
  user: UserProfile | null;
  onBackHome: () => void;
  onOpenAccount: () => void;
  onSaveResult: (payload: SaveResultInput) => Promise<boolean>;
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function GameView({
  quiz,
  language,
  t,
  user,
  onBackHome,
  onOpenAccount,
  onSaveResult,
}: GameViewProps) {
  const territories = useMemo(() => getTerritoriesForQuiz(quiz), [quiz]);
  const isSequentialDual = Boolean(quiz.requireBothNameAndCode);

  const [foundIds, setFoundIds] = useState<Set<string>>(() => new Set());
  const [status, setStatus] = useState<GameStatus>('playing');
  const [timedOut, setTimedOut] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');

  const [inputValue, setInputValue] = useState('');
  const [pendingTerritory, setPendingTerritory] = useState<Territory | null>(null);
  const [codeInputValue, setCodeInputValue] = useState('');
  const [feedback, setFeedback] = useState<{
    text: string;
    type: 'duplicate' | 'found';
  } | null>(null);

  const [timerMode, setTimerMode] = useState<TimerMode>('stopwatch');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);

  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const elapsedRef = useRef(0);
  const hasSavedRunRef = useRef(false);

  const resetGame = useCallback((nextMode?: TimerMode) => {
    setFoundIds(new Set());
    setStatus('playing');
    setTimedOut(false);
    setSaveState('idle');
    setInputValue('');
    setPendingTerritory(null);
    setCodeInputValue('');
    setFeedback(null);
    setElapsedSeconds(0);
    elapsedRef.current = 0;
    setHasStarted(false);
    setHighlightedId(null);
    hasSavedRunRef.current = false;
    if (nextMode) {
      setTimerMode(nextMode);
    }
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  // Focus input on initial mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Timer tick (handles countdown expiration directly in the interval callback)
  useEffect(() => {
    if (status !== 'playing' || !hasStarted || timerMode === 'unlimited') {
      return;
    }

    const interval = window.setInterval(() => {
      const next = elapsedRef.current + 1;
      if (timerMode === 'countdown' && next >= quiz.defaultCountdownSeconds) {
        elapsedRef.current = quiz.defaultCountdownSeconds;
        setElapsedSeconds(quiz.defaultCountdownSeconds);
        setStatus('abandoned');
        setTimedOut(true);
        return;
      }
      elapsedRef.current = next;
      setElapsedSeconds(next);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [status, hasStarted, timerMode, quiz.defaultCountdownSeconds]);

  // Auto-save result once when run ends (victory or give up) if user is authenticated
  useEffect(() => {
    if (status === 'playing' || !user || hasSavedRunRef.current) {
      return;
    }

    hasSavedRunRef.current = true;
    let cancelled = false;

    const persist = async () => {
      setSaveState('saving');
      const ok = await onSaveResult({
        quiz_id: quiz.id,
        score: foundIds.size,
        total: territories.length,
        time_seconds: timerMode === 'unlimited' ? 0 : elapsedSeconds,
        mode: timerMode,
        lang: language,
      });
      if (!cancelled) {
        setSaveState(ok ? 'saved' : 'error');
      }
    };

    void persist();

    return () => {
      cancelled = true;
    };
  }, [
    status,
    user,
    onSaveResult,
    quiz.id,
    foundIds.size,
    territories.length,
    timerMode,
    elapsedSeconds,
    language,
  ]);

  // Auto-clear duplicate/found feedback pill
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 1600);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const cancelPendingTerritory = useCallback(() => {
    setPendingTerritory(null);
    setInputValue('');
    setCodeInputValue('');
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  const tryValidateName = useCallback(
    (value: string, allowTrailingPrefixFuzzy: boolean) => {
      if (status !== 'playing') return false;
      if (isSequentialDual && pendingTerritory) return false;

      const result = validateTerritoryInput(value, territories, foundIds, {
        language,
        acceptDepartmentCode: isSequentialDual ? false : quiz.acceptDepartmentCode,
        allowTrailingPrefixFuzzy,
      });

      if (result.status === 'matched' && result.territory) {
        const matched = result.territory;

        if (isSequentialDual) {
          setPendingTerritory(matched);
          setInputValue(matched.names[language]);
          setCodeInputValue('');
          setFeedback(null);
          requestAnimationFrame(() => {
            codeInputRef.current?.focus();
          });
          return true;
        }

        const nextFound = new Set(foundIds);
        nextFound.add(matched.id);
        setFoundIds(nextFound);
        setInputValue('');
        setFeedback({
          text: matched.names[language],
          type: 'found',
        });

        if (nextFound.size === territories.length) {
          setStatus('won');
        }
        return true;
      }

      if (result.status === 'already_found' && result.territory) {
        setFeedback({
          text: t.alreadyFound(result.territory.names[language]),
          type: 'duplicate',
        });
      }

      return false;
    },
    [
      status,
      isSequentialDual,
      pendingTerritory,
      territories,
      foundIds,
      language,
      quiz.acceptDepartmentCode,
      t,
    ]
  );

  // Delayed trailing-prefix fuzzy check when user pauses typing a name
  useEffect(() => {
    if (status !== 'playing' || pendingTerritory || inputValue.trim().length < 4) return;
    const timer = window.setTimeout(() => {
      tryValidateName(inputValue, true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [inputValue, status, pendingTerritory, tryValidateName]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isSequentialDual && pendingTerritory) return;
    const val = e.target.value;
    setInputValue(val);
    if (!hasStarted && val.trim().length > 0) {
      setHasStarted(true);
    }
    tryValidateName(val, false);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      tryValidateName(inputValue, true);
    }
  };

  const handleCodeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (status !== 'playing' || !pendingTerritory || !pendingTerritory.code) return;
    const val = e.target.value;
    setCodeInputValue(val);

    const normalized = normalizeDepartmentCode(val);
    if (normalized === pendingTerritory.code.toLowerCase()) {
      const completed = pendingTerritory;
      const nextFound = new Set(foundIds);
      nextFound.add(completed.id);
      setFoundIds(nextFound);
      setPendingTerritory(null);
      setInputValue('');
      setCodeInputValue('');
      setFeedback({
        text: `${completed.code} — ${completed.names[language]} ✓`,
        type: 'found',
      });

      if (nextFound.size === territories.length) {
        setStatus('won');
      } else {
        requestAnimationFrame(() => {
          inputRef.current?.focus();
        });
      }
    }
  };

  const handleCodeInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Backspace' && codeInputValue === '') || e.key === 'Escape') {
      e.preventDefault();
      cancelPendingTerritory();
    }
  };

  const handleGiveUp = () => {
    setPendingTerritory(null);
    setCodeInputValue('');
    setStatus('abandoned');
    setTimedOut(false);
  };

  const handleModeSwitch = (mode: TimerMode) => {
    if (status !== 'playing' || foundIds.size > 0 || hasStarted) return;
    setTimerMode(mode);
    elapsedRef.current = 0;
    setElapsedSeconds(0);
    inputRef.current?.focus();
  };

  const displayedTime = useMemo(() => {
    if (timerMode === 'unlimited') return '∞';
    if (timerMode === 'countdown') {
      return formatDuration(quiz.defaultCountdownSeconds - elapsedSeconds);
    }
    return formatDuration(elapsedSeconds);
  }, [timerMode, elapsedSeconds, quiz.defaultCountdownSeconds]);

  const canChangeTimerMode = status === 'playing' && !hasStarted && foundIds.size === 0;
  const percentComplete =
    territories.length > 0 ? Math.round((foundIds.size / territories.length) * 100) : 0;

  return (
    <main className={styles.page}>
      {/* Sticky Industrial Control Bar */}
      <div className={styles.controlBar}>
        <div className={styles.controlBarInner}>
          <div className={styles.leftMeta}>
            <button
              type="button"
              className={styles.backButton}
              onClick={onBackHome}
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="square"
                strokeLinejoin="miter"
                aria-hidden="true"
              >
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
              <span className="mono">{t.backToHome}</span>
            </button>
            <h1 className={styles.quizTitle}>{quiz.titles[language]}</h1>
          </div>

          <div
            className={`${styles.inputGroup} ${
              isSequentialDual ? styles.dualInputGroup : ''
            }`}
          >
            {isSequentialDual ? (
              <div className={styles.dualInputsRow}>
                <div className={styles.inputWrapper}>
                  <input
                    ref={inputRef}
                    type="text"
                    className={`${styles.answerInput} ${
                      !pendingTerritory && status === 'playing'
                        ? styles.inputActiveStep
                        : ''
                    } ${pendingTerritory ? styles.inputLockedPending : ''}`}
                    value={pendingTerritory ? pendingTerritory.names[language] : inputValue}
                    onChange={handleInputChange}
                    onKeyDown={handleInputKeyDown}
                    onMouseDown={(e) => {
                      if (pendingTerritory && status === 'playing') {
                        e.preventDefault();
                        cancelPendingTerritory();
                      }
                    }}
                    readOnly={Boolean(pendingTerritory)}
                    disabled={status !== 'playing'}
                    placeholder={t.inputPlaceholderDeptName}
                    aria-label={t.deptNameInputAria}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                  />
                  {feedback && !pendingTerritory && (
                    <span
                      className={`${styles.feedbackTag} mono ${
                        feedback.type === 'duplicate'
                          ? styles.feedbackDuplicate
                          : styles.feedbackFound
                      }`}
                    >
                      {feedback.text}
                    </span>
                  )}
                </div>

                <input
                  ref={codeInputRef}
                  type="text"
                  className={`${styles.answerInput} ${styles.codeInput} mono ${
                    pendingTerritory && status === 'playing'
                      ? styles.inputActiveStep
                      : ''
                  }`}
                  value={codeInputValue}
                  onChange={handleCodeInputChange}
                  onKeyDown={handleCodeInputKeyDown}
                  disabled={!pendingTerritory || status !== 'playing'}
                  placeholder={t.inputPlaceholderDeptCode}
                  aria-label={t.deptCodeInputAria}
                  maxLength={4}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
              </div>
            ) : (
              <div className={styles.inputWrapper}>
                <input
                  ref={inputRef}
                  type="text"
                  className={styles.answerInput}
                  value={inputValue}
                  onChange={handleInputChange}
                  onKeyDown={handleInputKeyDown}
                  disabled={status !== 'playing'}
                  placeholder={t.inputPlaceholder}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
                {feedback && (
                  <span
                    className={`${styles.feedbackTag} mono ${
                      feedback.type === 'duplicate'
                        ? styles.feedbackDuplicate
                        : styles.feedbackFound
                    }`}
                  >
                    {feedback.text}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className={styles.statsGroup}>
            <div className={`${styles.scoreBadge} tabular-nums`}>
              <span className={styles.scorePrimary}>{foundIds.size}</span>
              <span className={styles.scoreSlash}>/</span>
              <span>{territories.length}</span>
              <span className={styles.scorePercent}>{percentComplete}%</span>
            </div>

            <div className={styles.timerGroup}>
              {canChangeTimerMode && (
                <div className={styles.timerModeSwitch} role="group" aria-label="Timer mode">
                  <button
                    type="button"
                    className={`${styles.modeBtn} mono ${
                      timerMode === 'stopwatch' ? styles.modeActive : ''
                    }`}
                    onClick={() => handleModeSwitch('stopwatch')}
                  >
                    {t.timerModeStopwatch}
                  </button>
                  <button
                    type="button"
                    className={`${styles.modeBtn} mono ${
                      timerMode === 'countdown' ? styles.modeActive : ''
                    }`}
                    onClick={() => handleModeSwitch('countdown')}
                  >
                    {t.timerModeCountdown}
                  </button>
                  <button
                    type="button"
                    className={`${styles.modeBtn} mono ${
                      timerMode === 'unlimited' ? styles.modeActive : ''
                    }`}
                    onClick={() => handleModeSwitch('unlimited')}
                  >
                    {t.timerModeUnlimited}
                  </button>
                </div>
              )}

              <div
                className={`${styles.timerDisplay} tabular-nums ${
                  timerMode === 'countdown' &&
                  quiz.defaultCountdownSeconds - elapsedSeconds <= 30 &&
                  status === 'playing'
                    ? styles.timerUrgent
                    : ''
                }`}
              >
                {displayedTime}
              </div>
            </div>

            {status === 'playing' ? (
              <button
                type="button"
                className={styles.giveUpButton}
                onClick={handleGiveUp}
              >
                {t.giveUp}
              </button>
            ) : (
              <button
                type="button"
                className={styles.playAgainButton}
                onClick={() => resetGame()}
              >
                {t.playAgain}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={styles.workspace}>
        {/* End-of-game telemetry banner */}
        {status !== 'playing' && (
          <div
            className={`${styles.resultBanner} ${
              status === 'won' ? styles.bannerSuccess : styles.bannerEnded
            }`}
            role="status"
          >
            <div className={styles.bannerInfo}>
              <div className={styles.bannerTitleRow}>
                <h2 className={`${styles.bannerTitle} mono`}>
                  {status === 'won'
                    ? t.victoryTitle
                    : timedOut
                    ? t.timeUpTitle
                    : t.abandonedTitle}
                </h2>

                {user && saveState !== 'idle' && (
                  <span
                    className={`${styles.saveBadge} mono ${
                      saveState === 'saved'
                        ? styles.saveBadgeOk
                        : saveState === 'error'
                        ? styles.saveBadgeError
                        : styles.saveBadgePending
                    }`}
                  >
                    <span className={styles.saveDot} aria-hidden="true" />
                    {saveState === 'saving'
                      ? t.resultSaving
                      : saveState === 'saved'
                      ? t.resultSaved
                      : t.resultSaveError}
                  </span>
                )}
              </div>

              <p className={styles.bannerSubtitle}>
                {status === 'won'
                  ? t.victorySubtitle(
                      timerMode === 'unlimited'
                        ? t.timerModeUnlimited
                        : formatDuration(elapsedSeconds),
                      territories.length
                    )
                  : t.abandonedSubtitle(foundIds.size, territories.length)}
              </p>

              {!user && (
                <div className={styles.guestNotice}>
                  <span>{t.resultGuestHint}</span>
                  <button
                    type="button"
                    className={styles.guestLoginLink}
                    onClick={onOpenAccount}
                  >
                    {t.accountLoginButton}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className={styles.playAgainButton}
              onClick={() => resetGame()}
            >
              {t.playAgain}
            </button>
          </div>
        )}

        {/* Interactive SVG Map */}
        <InteractiveMap
          quiz={quiz}
          territories={territories}
          foundIds={foundIds}
          status={status}
          language={language}
          t={t}
          highlightedTerritoryId={highlightedId}
          onHoverTerritory={setHighlightedId}
        />

        {/* Answers Registry Table */}
        <AnswersTable
          quiz={quiz}
          territories={territories}
          foundIds={foundIds}
          status={status}
          language={language}
          t={t}
          highlightedTerritoryId={highlightedId}
          onHoverTerritory={setHighlightedId}
        />
      </div>
    </main>
  );
}

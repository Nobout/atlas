import { useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  deleteAccount,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '../api/client';
import { QUIZZES } from '../data/quizzes';
import type { UITranslations } from '../i18n/translations';
import type { BestQuizScore, QuizResultRecord, UserProfile } from '../types/account';
import type { Language, TimerMode } from '../types/quiz';
import styles from './AccountModal.module.css';

interface AccountModalProps {
  isOpen: boolean;
  language: Language;
  t: UITranslations;
  user: UserProfile | null;
  apiAvailable: boolean;
  history: QuizResultRecord[];
  bestByQuiz: BestQuizScore[];
  totalGames: number;
  loadingResults: boolean;
  onClose: () => void;
  onAuthSuccess: (user: UserProfile) => void;
  onLoggedOut: () => void;
  onRefreshResults: () => void;
}

type AuthTab = 'login' | 'register';
type ProfileTab = 'best' | 'history' | 'settings';

function EyeIcon({ visible }: { visible: boolean }) {
  if (visible) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
        aria-hidden="true"
      >
        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <path d="M1 1l22 22" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
  minLength?: number;
  maxLength?: number;
  hint?: string;
  disabled?: boolean;
  showAriaLabel: string;
  hideAriaLabel: string;
}

function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  minLength,
  maxLength = 128,
  hint,
  disabled = false,
  showAriaLabel,
  hideAriaLabel,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <label className={styles.field}>
      <span className={`${styles.fieldLabel} mono`}>{label}</span>
      <div className={styles.passwordWrapper}>
        <input
          type={visible ? 'text' : 'password'}
          className={`${styles.input} ${styles.passwordInput}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
          disabled={disabled}
          minLength={minLength}
          maxLength={maxLength}
        />
        <button
          type="button"
          className={styles.eyeButton}
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? hideAriaLabel : showAriaLabel}
          aria-pressed={visible}
        >
          <EyeIcon visible={visible} />
        </button>
      </div>
      {hint && <span className={styles.fieldHint}>{hint}</span>}
    </label>
  );
}

function formatSeconds(totalSeconds: number, mode: TimerMode): string {
  if (mode === 'unlimited') return '∞';
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatDate(iso: string, language: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function formatDateTime(iso: string, language: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function AccountModal({
  isOpen,
  language,
  t,
  user,
  apiAvailable,
  history,
  bestByQuiz,
  totalGames,
  loadingResults,
  onClose,
  onAuthSuccess,
  onLoggedOut,
  onRefreshResults,
}: AccountModalProps) {
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [profileTab, setProfileTab] = useState<ProfileTab>('best');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete account confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteChecked, setDeleteChecked] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const quizTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const q of QUIZZES) {
      map.set(q.id, q.titles[language]);
    }
    return map;
  }, [language]);

  const perfectRunsCount = useMemo(
    () => history.filter((item) => item.score === item.total).length,
    [history]
  );

  // Refresh results when opened for an authenticated user
  useEffect(() => {
    if (isOpen && user) {
      onRefreshResults();
    }
  }, [isOpen, user, onRefreshResults]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const mapApiError = (err: unknown): string => {
    if (err instanceof ApiError) {
      if (err.unavailable) return t.apiOfflineMessage;
      switch (err.code) {
        case 'USERNAME_TAKEN':
          return t.errorUsernameTaken;
        case 'INVALID_CREDENTIALS':
          return t.errorInvalidCredentials;
        case 'INVALID_USERNAME':
          return t.errorInvalidUsername;
        case 'INVALID_PASSWORD':
          return err.status === 403 ? t.errorIncorrectPassword : t.errorInvalidPassword;
        default:
          return t.errorGeneric;
      }
    }
    return t.errorGeneric;
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!apiAvailable) {
      setAuthError(t.apiOfflineMessage);
      return;
    }

    if (authTab === 'register' && password !== confirmPassword) {
      setAuthError(t.errorPasswordsMismatch);
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser =
        authTab === 'login'
          ? await loginAccount(username.trim(), password)
          : await registerAccount(username.trim(), password);

      setUsername('');
      setPassword('');
      setConfirmPassword('');
      setProfileTab('best');
      onAuthSuccess(signedInUser);
    } catch (err) {
      setAuthError(mapApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutAccount();
    } finally {
      onLoggedOut();
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    if (!deleteChecked || !deletePassword) return;

    setDeleting(true);
    try {
      await deleteAccount(deletePassword);
      setShowDeleteConfirm(false);
      setDeletePassword('');
      setDeleteChecked(false);
      onLoggedOut();
    } catch (err) {
      setDeleteError(mapApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  const modeLabel = (mode: TimerMode): string => {
    if (mode === 'countdown') return t.timerModeCountdown;
    if (mode === 'unlimited') return t.timerModeUnlimited;
    return t.timerModeStopwatch;
  };

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleGroup}>
            <span className={`${styles.modalTag} mono`}>
              {user ? t.profileTitle : t.guestModeBadge}
            </span>
            <h2 id="account-modal-title" className={styles.modalTitle}>
              {user ? user.username : authTab === 'login' ? t.tabLogin : t.tabRegister}
            </h2>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label={t.closeModal}
          >
            ✕
          </button>
        </div>

        {!user ? (
          <div className={styles.body}>
            {apiAvailable ? (
              <p className={styles.guestHint}>{t.guestModeHint}</p>
            ) : (
              <div className={styles.offlineAlert} role="status">
                <p>{t.apiOfflineMessage}</p>
              </div>
            )}

            <div className={styles.tabs} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'login'}
                className={`${styles.tab} mono ${authTab === 'login' ? styles.tabActive : ''}`}
                onClick={() => {
                  setAuthTab('login');
                  setAuthError(null);
                }}
              >
                {t.tabLogin}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'register'}
                className={`${styles.tab} mono ${authTab === 'register' ? styles.tabActive : ''}`}
                onClick={() => {
                  setAuthTab('register');
                  setAuthError(null);
                }}
              >
                {t.tabRegister}
              </button>
            </div>

            <form className={styles.form} onSubmit={handleAuthSubmit}>
              <label className={styles.field}>
                <span className={`${styles.fieldLabel} mono`}>
                  {authTab === 'register' ? t.usernameRegisterLabel : t.usernameLabel}
                </span>
                <input
                  type="text"
                  className={styles.input}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.usernamePlaceholder}
                  autoComplete="username"
                  required
                  disabled={!apiAvailable}
                  minLength={3}
                  maxLength={24}
                />
                {authTab === 'register' && (
                  <span className={styles.fieldHint}>{t.usernameHint}</span>
                )}
              </label>

              <PasswordField
                label={t.passwordLabel}
                value={password}
                onChange={setPassword}
                placeholder={t.passwordPlaceholder}
                autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                minLength={authTab === 'register' ? 8 : 1}
                hint={authTab === 'register' ? t.passwordHint : undefined}
                disabled={!apiAvailable}
                showAriaLabel={t.showPasswordAria}
                hideAriaLabel={t.hidePasswordAria}
              />

              {authTab === 'register' && (
                <PasswordField
                  label={t.confirmPasswordLabel}
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder={t.passwordPlaceholder}
                  autoComplete="new-password"
                  minLength={8}
                  disabled={!apiAvailable}
                  showAriaLabel={t.showPasswordAria}
                  hideAriaLabel={t.hidePasswordAria}
                />
              )}

              {authError && (
                <div className={styles.errorBox} role="alert">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                className={styles.primaryButton}
                disabled={submitting || !apiAvailable}
              >
                {submitting
                  ? t.submitting
                  : authTab === 'login'
                  ? t.submitLogin
                  : t.submitRegister}
              </button>
            </form>
          </div>
        ) : (
          <div className={styles.body}>
            <div className={styles.profileMetaBar}>
              <span className={`${styles.memberDate} mono`}>
                {t.memberSince(formatDate(user.created_at, language))}
              </span>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={handleLogout}
              >
                {t.logoutButton}
              </button>
            </div>

            <div className={styles.statsStrip}>
              <div className={styles.statCell}>
                <span className={`${styles.statValue} tabular-nums`}>{totalGames}</span>
                <span className={`${styles.statLabel} mono`}>{t.statTotalGames}</span>
              </div>
              <div className={styles.statCell}>
                <span className={`${styles.statValue} tabular-nums`}>{bestByQuiz.length}</span>
                <span className={`${styles.statLabel} mono`}>{t.statQuizzesPlayed}</span>
              </div>
              <div className={styles.statCell}>
                <span className={`${styles.statValue} tabular-nums`}>{perfectRunsCount}</span>
                <span className={`${styles.statLabel} mono`}>{t.statPerfectRuns}</span>
              </div>
            </div>

            <div className={styles.tabs} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={profileTab === 'best'}
                className={`${styles.tab} mono ${profileTab === 'best' ? styles.tabActive : ''}`}
                onClick={() => setProfileTab('best')}
              >
                {t.tabBestScores}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={profileTab === 'history'}
                className={`${styles.tab} mono ${profileTab === 'history' ? styles.tabActive : ''}`}
                onClick={() => setProfileTab('history')}
              >
                {t.tabHistory}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={profileTab === 'settings'}
                className={`${styles.tab} mono ${profileTab === 'settings' ? styles.tabActive : ''}`}
                onClick={() => setProfileTab('settings')}
              >
                {t.tabDangerZone}
              </button>
            </div>

            {profileTab === 'best' && (
              <div className={styles.tableContainer}>
                {loadingResults ? (
                  <p className={`${styles.emptyMessage} mono`}>{t.submitting}</p>
                ) : bestByQuiz.length === 0 ? (
                  <p className={styles.emptyMessage}>{t.noResultsYet}</p>
                ) : (
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>{t.colQuiz}</th>
                        <th>{t.colBestScore}</th>
                        <th>{t.colTime}</th>
                        <th>{t.colMode}</th>
                        <th>{t.colAttempts}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bestByQuiz.map((row) => (
                        <tr key={row.quiz_id}>
                          <td className={styles.quizCell}>
                            {quizTitleById.get(row.quiz_id) ?? row.quiz_id}
                          </td>
                          <td className="tabular-nums">
                            <span
                              className={
                                row.best_percentage === 100
                                  ? styles.scorePerfect
                                  : styles.scoreValue
                              }
                            >
                              {row.best_score}/{row.total} ({row.best_percentage}%)
                            </span>
                          </td>
                          <td className="tabular-nums">
                            {formatSeconds(row.best_time_seconds, row.best_mode)}
                          </td>
                          <td className="mono">{modeLabel(row.best_mode)}</td>
                          <td className="tabular-nums">{row.attempts}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {profileTab === 'history' && (
              <div className={styles.tableContainer}>
                {loadingResults ? (
                  <p className={`${styles.emptyMessage} mono`}>{t.submitting}</p>
                ) : history.length === 0 ? (
                  <p className={styles.emptyMessage}>{t.noResultsYet}</p>
                ) : (
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>{t.colQuiz}</th>
                        <th>{t.colScore}</th>
                        <th>{t.colTime}</th>
                        <th>{t.colMode}</th>
                        <th>{t.colDate}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((row) => (
                        <tr key={row.id}>
                          <td className={styles.quizCell}>
                            {quizTitleById.get(row.quiz_id) ?? row.quiz_id}
                          </td>
                          <td className="tabular-nums">
                            <span
                              className={
                                row.score === row.total
                                  ? styles.scorePerfect
                                  : styles.scoreValue
                              }
                            >
                              {row.score}/{row.total} ({row.percentage}%)
                            </span>
                          </td>
                          <td className="tabular-nums">
                            {formatSeconds(row.time_seconds, row.mode)}
                          </td>
                          <td className="mono">{modeLabel(row.mode)}</td>
                          <td className="tabular-nums">
                            {formatDateTime(row.completed_at, language)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {profileTab === 'settings' && (
              <div className={styles.dangerBox}>
                <h3 className={`${styles.dangerTitle} mono`}>{t.dangerZoneTitle}</h3>
                <p className={styles.dangerDesc}>{t.dangerZoneDesc}</p>

                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    className={styles.dangerButton}
                    onClick={() => {
                      setShowDeleteConfirm(true);
                      setDeleteError(null);
                    }}
                  >
                    {t.deleteAccountTrigger}
                  </button>
                ) : (
                  <form className={styles.confirmBox} onSubmit={handleDeleteAccount}>
                    <h4 className={`${styles.confirmTitle} mono`}>
                      {t.deleteConfirmTitle}
                    </h4>
                    <p className={styles.confirmDesc}>{t.deleteConfirmDesc}</p>

                    <PasswordField
                      label={t.deleteConfirmPasswordLabel}
                      value={deletePassword}
                      onChange={setDeletePassword}
                      placeholder={t.passwordPlaceholder}
                      autoComplete="current-password"
                      showAriaLabel={t.showPasswordAria}
                      hideAriaLabel={t.hidePasswordAria}
                    />

                    <label className={styles.checkboxRow}>
                      <input
                        type="checkbox"
                        checked={deleteChecked}
                        onChange={(e) => setDeleteChecked(e.target.checked)}
                      />
                      <span>{t.deleteConfirmCheckbox}</span>
                    </label>

                    {deleteError && (
                      <div className={styles.errorBox} role="alert">
                        {deleteError}
                      </div>
                    )}

                    <div className={styles.confirmActions}>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => {
                          setShowDeleteConfirm(false);
                          setDeletePassword('');
                          setDeleteChecked(false);
                          setDeleteError(null);
                        }}
                      >
                        {t.cancelAction}
                      </button>
                      <button
                        type="submit"
                        className={styles.dangerSolidButton}
                        disabled={deleting || !deleteChecked || !deletePassword}
                      >
                        {deleting ? t.submitting : t.deleteConfirmAction}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

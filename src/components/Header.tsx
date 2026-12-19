import type { UITranslations } from '../i18n/translations';
import type { UserProfile } from '../types/account';
import type { Language, Theme } from '../types/quiz';
import styles from './Header.module.css';

interface HeaderProps {
  language: Language;
  theme: Theme;
  t: UITranslations;
  user: UserProfile | null;
  onSelectLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onNavigateHome: () => void;
  onOpenAccount: () => void;
}

export function Header({
  language,
  theme,
  t,
  user,
  onSelectLanguage,
  onToggleTheme,
  onNavigateHome,
  onOpenAccount,
}: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <button
          type="button"
          className={styles.brandButton}
          onClick={onNavigateHome}
        >
          <span className={styles.logoMark} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="17"
              height="17"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="square"
              strokeLinejoin="miter"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M3.5 9h17M3.5 15h17" />
              <path d="M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18" />
            </svg>
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>{t.appName}</span>
            <span className={`${styles.brandTag} mono`}>2D // SVG</span>
          </span>
        </button>

        <div className={styles.controls}>
          <div className={styles.langSwitch} role="group" aria-label="Language">
            <button
              type="button"
              className={`${styles.langButton} mono ${language === 'fr' ? styles.langActive : ''}`}
              onClick={() => onSelectLanguage('fr')}
              aria-pressed={language === 'fr'}
            >
              FR
            </button>
            <button
              type="button"
              className={`${styles.langButton} mono ${language === 'en' ? styles.langActive : ''}`}
              onClick={() => onSelectLanguage('en')}
              aria-pressed={language === 'en'}
            >
              EN
            </button>
          </div>

          <span className={styles.separator} aria-hidden="true" />

          <button
            type="button"
            className={styles.controlButton}
            onClick={onToggleTheme}
            aria-label={t.toggleThemeAria}
            title={theme === 'light' ? t.themeDark : t.themeLight}
          >
            {theme === 'light' ? (
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="square"
                strokeLinejoin="miter"
                aria-hidden="true"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="square"
                strokeLinejoin="miter"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            )}
            <span className={styles.controlLabel}>
              {theme === 'light' ? t.themeDark : t.themeLight}
            </span>
          </button>

          <span className={styles.separator} aria-hidden="true" />

          <button
            type="button"
            className={`${styles.accountButton} ${user ? styles.accountSignedIn : ''}`}
            onClick={onOpenAccount}
            aria-label={user ? `${t.accountProfileButton}: ${user.username}` : t.accountLoginButton}
          >
            {user ? (
              <>
                <span className={styles.statusDot} aria-hidden="true" />
                <span className={`${styles.accountName} mono`}>{user.username}</span>
              </>
            ) : (
              <>
                <svg
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  aria-hidden="true"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <span>{t.accountLoginButton}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

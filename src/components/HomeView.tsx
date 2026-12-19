import { useMemo, useState } from 'react';
import { QUIZZES } from '../data/quizzes';
import type { UITranslations } from '../i18n/translations';
import type { BestQuizScore } from '../types/account';
import type { Language, QuizCategory, QuizConfig } from '../types/quiz';
import { MapPreview } from './MapPreview';
import styles from './HomeView.module.css';

interface HomeViewProps {
  language: Language;
  t: UITranslations;
  bestByQuiz: ReadonlyMap<string, BestQuizScore>;
  onSelectQuiz: (quizId: string) => void;
}

type CategoryFilter = 'all' | QuizCategory;

export function HomeView({ language, t, bestByQuiz, onSelectQuiz }: HomeViewProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [search, setSearch] = useState<string>('');

  const filteredQuizzes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return QUIZZES.filter((quiz) => {
      if (filter !== 'all' && quiz.category !== filter) return false;
      if (!query) return true;
      return (
        quiz.titles.fr.toLowerCase().includes(query) ||
        quiz.titles.en.toLowerCase().includes(query) ||
        quiz.descriptions[language].toLowerCase().includes(query)
      );
    });
  }, [filter, search, language]);

  const handleCardClick = (quiz: QuizConfig) => {
    onSelectQuiz(quiz.id);
  };

  return (
    <main className={styles.container}>
      <section className={styles.hero}>
        <div className={styles.heroHeader}>
          <div className={styles.heroHeading}>
            <div className={`${styles.eyebrow} mono`}>
              <span className={styles.eyebrowAccent} aria-hidden="true" />
              <span>{t.catalogLabel}</span>
              <span className={styles.eyebrowDivider}>//</span>
              <span>{t.modulesAvailable(filteredQuizzes.length)}</span>
            </div>
            <h1 className={styles.title}>{t.appName}</h1>
            <p className={styles.subtitle}>{t.tagline}</p>
          </div>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.filters} role="tablist" aria-label="Category filter">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`${styles.filterTab} ${filter === 'all' ? styles.filterActive : ''}`}
              onClick={() => setFilter('all')}
            >
              {t.filterAll}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'world'}
              className={`${styles.filterTab} ${filter === 'world' ? styles.filterActive : ''}`}
              onClick={() => setFilter('world')}
            >
              {t.filterWorld}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'france'}
              className={`${styles.filterTab} ${filter === 'france' ? styles.filterActive : ''}`}
              onClick={() => setFilter('france')}
            >
              {t.filterFrance}
            </button>
          </div>

          <div className={styles.searchWrapper}>
            <svg
              className={styles.searchIcon}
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
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              className={styles.searchInput}
              placeholder={t.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={t.searchPlaceholder}
            />
          </div>
        </div>
      </section>

      {filteredQuizzes.length === 0 ? (
        <div className={styles.emptyState}>{t.noQuizzesFound}</div>
      ) : (
        <section className={styles.grid} aria-label="Quizzes">
          {filteredQuizzes.map((quiz, index) => {
            const best = bestByQuiz.get(quiz.id);
            const moduleIndex = String(index + 1).padStart(2, '0');

            return (
              <article key={quiz.id} className={styles.card}>
                <button
                  type="button"
                  className={styles.cardButton}
                  onClick={() => handleCardClick(quiz)}
                >
                  <div className={styles.cardTopBar}>
                    <div className={styles.nameplate}>
                      <span className={`${styles.modulePlaque} mono`}>{moduleIndex}</span>
                      <span className={`${styles.moduleCategory} mono`}>
                        {quiz.category === 'world'
                          ? t.filterWorld.toUpperCase()
                          : t.filterFrance.toUpperCase()}
                      </span>
                    </div>
                    <span className={`${styles.countBadge} tabular-nums`}>
                      {t.territoriesCount(quiz.territoryIds.length)}
                    </span>
                  </div>

                  <div className={styles.previewBox}>
                    <MapPreview quiz={quiz} />
                  </div>

                  <div className={styles.cardBody}>
                    <h2 className={styles.cardTitle}>{quiz.titles[language]}</h2>
                    <p className={styles.cardDescription}>{quiz.descriptions[language]}</p>
                  </div>

                  <div className={styles.cardFooter}>
                    {best ? (
                      <span
                        className={`${styles.bestTag} tabular-nums ${
                          best.best_percentage === 100 ? styles.bestTagPerfect : ''
                        }`}
                      >
                        {best.best_score}/{best.total} ({best.best_percentage}%)
                      </span>
                    ) : (
                      <span className={`${styles.idleTag} mono`}>-- // --</span>
                    )}

                    <span className={styles.cardCta}>
                      <span>{t.playQuiz}</span>
                      <span className={styles.ctaArrow} aria-hidden="true">↗</span>
                    </span>
                  </div>
                </button>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

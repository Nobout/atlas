import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchCurrentUser,
  fetchUserResults,
  saveQuizResult,
} from './api/client';
import { AccountModal } from './components/AccountModal';
import { GameView } from './components/GameView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { QUIZZES } from './data/quizzes';
import { TRANSLATIONS } from './i18n/translations';
import type {
  BestQuizScore,
  QuizResultRecord,
  SaveResultInput,
  UserProfile,
} from './types/account';
import type { Language, Theme } from './types/quiz';

export function App() {
  const [language, setLanguage] = useState<Language>('fr');
  const [theme, setTheme] = useState<Theme>('light');
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);

  // Account & Results state (optional — 100% playable as guest)
  const [user, setUser] = useState<UserProfile | null>(null);
  const [apiAvailable, setApiAvailable] = useState<boolean>(true);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const [history, setHistory] = useState<QuizResultRecord[]>([]);
  const [bestByQuiz, setBestByQuiz] = useState<BestQuizScore[]>([]);
  const [totalGames, setTotalGames] = useState(0);
  const [loadingResults, setLoadingResults] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const loadResults = useCallback(async () => {
    setLoadingResults(true);
    try {
      const data = await fetchUserResults();
      setHistory(data.history);
      setBestByQuiz(data.bestByQuiz);
      setTotalGames(data.totalGames);
    } catch {
      // Non-blocking: ignore if offline or unauthenticated
    } finally {
      setLoadingResults(false);
    }
  }, []);

  // Check existing session on startup without blocking guest mode
  useEffect(() => {
    let active = true;
    const initAuth = async () => {
      const session = await fetchCurrentUser();
      if (!active) return;
      setApiAvailable(session.apiAvailable);
      setUser(session.user);
      if (session.user) {
        void loadResults();
      }
    };
    void initAuth();
    return () => {
      active = false;
    };
  }, [loadResults]);

  const handleAuthSuccess = useCallback(
    (signedInUser: UserProfile) => {
      setUser(signedInUser);
      setApiAvailable(true);
      void loadResults();
    },
    [loadResults]
  );

  const handleLoggedOut = useCallback(() => {
    setUser(null);
    setHistory([]);
    setBestByQuiz([]);
    setTotalGames(0);
  }, []);

  const handleSaveResult = useCallback(
    async (payload: SaveResultInput): Promise<boolean> => {
      try {
        await saveQuizResult(payload);
        void loadResults();
        return true;
      } catch {
        return false;
      }
    },
    [loadResults]
  );

  const bestByQuizMap = useMemo(() => {
    const map = new Map<string, BestQuizScore>();
    for (const item of bestByQuiz) {
      map.set(item.quiz_id, item);
    }
    return map;
  }, [bestByQuiz]);

  const activeQuiz = useMemo(
    () => QUIZZES.find((q) => q.id === activeQuizId) ?? null,
    [activeQuizId]
  );

  const t = TRANSLATIONS[language];

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <div>
      <Header
        language={language}
        theme={theme}
        t={t}
        user={user}
        onSelectLanguage={setLanguage}
        onToggleTheme={handleToggleTheme}
        onNavigateHome={() => setActiveQuizId(null)}
        onOpenAccount={() => setAccountModalOpen(true)}
      />

      {activeQuiz ? (
        <GameView
          key={activeQuiz.id}
          quiz={activeQuiz}
          language={language}
          t={t}
          user={user}
          onBackHome={() => setActiveQuizId(null)}
          onOpenAccount={() => setAccountModalOpen(true)}
          onSaveResult={handleSaveResult}
        />
      ) : (
        <HomeView
          language={language}
          t={t}
          bestByQuiz={bestByQuizMap}
          onSelectQuiz={(quizId) => setActiveQuizId(quizId)}
        />
      )}

      {accountModalOpen && (
        <AccountModal
          isOpen={accountModalOpen}
          language={language}
          t={t}
          user={user}
          apiAvailable={apiAvailable}
          history={history}
          bestByQuiz={bestByQuiz}
          totalGames={totalGames}
          loadingResults={loadingResults}
          onClose={() => setAccountModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
          onLoggedOut={handleLoggedOut}
          onRefreshResults={loadResults}
        />
      )}
    </div>
  );
}

export default App;

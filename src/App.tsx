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

interface NavHistoryState {
  atlasNav: true;
  quizId: string | null;
  accountOpen: boolean;
  depth: number;
}

const VALID_QUIZ_IDS = new Set(QUIZZES.map((q) => q.id));

function isNavHistoryState(value: unknown): value is NavHistoryState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as Record<string, unknown>).atlasNav === true
  );
}

function buildHash(quizId: string | null, accountOpen: boolean): string {
  if (quizId && accountOpen) return `#/quiz/${quizId}/account`;
  if (quizId) return `#/quiz/${quizId}`;
  if (accountOpen) return '#/account';
  return '#/';
}

function parseHash(hash: string): { quizId: string | null; accountOpen: boolean } {
  const cleaned = hash.replace(/^#\/?/, '');
  if (!cleaned) return { quizId: null, accountOpen: false };
  if (cleaned === 'account') return { quizId: null, accountOpen: true };

  const quizAccountMatch = cleaned.match(/^quiz\/([^/]+)\/account$/);
  if (quizAccountMatch && quizAccountMatch[1] && VALID_QUIZ_IDS.has(quizAccountMatch[1])) {
    return { quizId: quizAccountMatch[1], accountOpen: true };
  }

  const quizMatch = cleaned.match(/^quiz\/([^/]+)$/);
  if (quizMatch && quizMatch[1] && VALID_QUIZ_IDS.has(quizMatch[1])) {
    return { quizId: quizMatch[1], accountOpen: false };
  }

  return { quizId: null, accountOpen: false };
}

function getInitialNav(): { quizId: string | null; accountOpen: boolean } {
  if (typeof window === 'undefined') {
    return { quizId: null, accountOpen: false };
  }
  const existing = window.history.state;
  if (isNavHistoryState(existing)) {
    const validQuizId =
      existing.quizId && VALID_QUIZ_IDS.has(existing.quizId) ? existing.quizId : null;
    return { quizId: validQuizId, accountOpen: Boolean(existing.accountOpen) };
  }
  return parseHash(window.location.hash);
}

export function App() {
  const initialNav = useMemo(() => getInitialNav(), []);

  const [language, setLanguage] = useState<Language>('fr');
  const [theme, setTheme] = useState<Theme>('light');
  const [activeQuizId, setActiveQuizId] = useState<string | null>(initialNav.quizId);

  // Account & Results state (optional — 100% playable as guest)
  const [user, setUser] = useState<UserProfile | null>(null);
  const [apiAvailable, setApiAvailable] = useState<boolean>(true);
  const [accountModalOpen, setAccountModalOpen] = useState(initialNav.accountOpen);

  const [history, setHistory] = useState<QuizResultRecord[]>([]);
  const [bestByQuiz, setBestByQuiz] = useState<BestQuizScore[]>([]);
  const [totalGames, setTotalGames] = useState(0);
  const [loadingResults, setLoadingResults] = useState(false);

  // Initialize base history entry and listen for browser / mouse Back-Forward (popstate)
  useEffect(() => {
    const currentState = window.history.state;
    if (!isNavHistoryState(currentState)) {
      const baseState: NavHistoryState = {
        atlasNav: true,
        quizId: initialNav.quizId,
        accountOpen: initialNav.accountOpen,
        depth: 0,
      };
      window.history.replaceState(
        baseState,
        '',
        buildHash(baseState.quizId, baseState.accountOpen)
      );
    }

    const handlePopState = (event: PopStateEvent) => {
      if (isNavHistoryState(event.state)) {
        const nextQuizId =
          event.state.quizId && VALID_QUIZ_IDS.has(event.state.quizId)
            ? event.state.quizId
            : null;
        setActiveQuizId(nextQuizId);
        setAccountModalOpen(Boolean(event.state.accountOpen));
        return;
      }

      const parsed = parseHash(window.location.hash);
      setActiveQuizId(parsed.quizId);
      setAccountModalOpen(parsed.accountOpen);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [initialNav]);

  const navigateToQuiz = useCallback((quizId: string) => {
    const currentDepth = isNavHistoryState(window.history.state)
      ? window.history.state.depth
      : 0;
    const nextState: NavHistoryState = {
      atlasNav: true,
      quizId,
      accountOpen: false,
      depth: currentDepth + 1,
    };
    window.history.pushState(nextState, '', buildHash(quizId, false));
    setActiveQuizId(quizId);
    setAccountModalOpen(false);
  }, []);

  const navigateHome = useCallback(() => {
    if (activeQuizId === null && !accountModalOpen) return;

    const currentState = window.history.state;
    if (isNavHistoryState(currentState) && currentState.depth > 0) {
      if (currentState.depth === 1) {
        window.history.back();
      } else {
        window.history.go(-currentState.depth);
      }
      return;
    }

    const homeState: NavHistoryState = {
      atlasNav: true,
      quizId: null,
      accountOpen: false,
      depth: 0,
    };
    window.history.replaceState(homeState, '', buildHash(null, false));
    setActiveQuizId(null);
    setAccountModalOpen(false);
  }, [activeQuizId, accountModalOpen]);

  const openAccountModal = useCallback(() => {
    if (accountModalOpen) return;
    const currentDepth = isNavHistoryState(window.history.state)
      ? window.history.state.depth
      : 0;
    const nextState: NavHistoryState = {
      atlasNav: true,
      quizId: activeQuizId,
      accountOpen: true,
      depth: currentDepth + 1,
    };
    window.history.pushState(nextState, '', buildHash(activeQuizId, true));
    setAccountModalOpen(true);
  }, [accountModalOpen, activeQuizId]);

  const closeAccountModal = useCallback(() => {
    if (!accountModalOpen) return;

    const currentState = window.history.state;
    if (isNavHistoryState(currentState) && currentState.accountOpen && currentState.depth > 0) {
      window.history.back();
      return;
    }

    const nextState: NavHistoryState = {
      atlasNav: true,
      quizId: activeQuizId,
      accountOpen: false,
      depth: 0,
    };
    window.history.replaceState(nextState, '', buildHash(activeQuizId, false));
    setAccountModalOpen(false);
  }, [accountModalOpen, activeQuizId]);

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
        onNavigateHome={navigateHome}
        onOpenAccount={openAccountModal}
      />

      {activeQuiz ? (
        <GameView
          key={activeQuiz.id}
          quiz={activeQuiz}
          language={language}
          t={t}
          user={user}
          onBackHome={navigateHome}
          onOpenAccount={openAccountModal}
          onSaveResult={handleSaveResult}
        />
      ) : (
        <HomeView
          language={language}
          t={t}
          bestByQuiz={bestByQuizMap}
          onSelectQuiz={navigateToQuiz}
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
          onClose={closeAccountModal}
          onAuthSuccess={handleAuthSuccess}
          onLoggedOut={handleLoggedOut}
          onRefreshResults={loadResults}
        />
      )}
    </div>
  );
}

export default App;

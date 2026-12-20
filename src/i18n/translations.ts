import type { Language } from '../types/quiz';

export interface UITranslations {
  appName: string;
  tagline: string;
  catalogLabel: string;
  modulesAvailable: (count: number) => string;
  themeLight: string;
  themeDark: string;
  toggleThemeAria: string;
  filterAll: string;
  filterWorld: string;
  filterFrance: string;
  searchPlaceholder: string;
  noQuizzesFound: string;
  territoriesCount: (count: number) => string;
  playQuiz: string;
  backToHome: string;
  inputPlaceholder: string;
  inputPlaceholderCodes: string;
  inputPlaceholderDeptName: string;
  inputPlaceholderDeptCode: string;
  deptNameInputAria: string;
  deptCodeInputAria: string;
  alreadyFound: (name: string) => string;
  timerModeStopwatch: string;
  timerModeCountdown: string;
  timerModeUnlimited: string;
  giveUp: string;
  playAgain: string;
  victoryTitle: string;
  victorySubtitle: (time: string, total: number) => string;
  abandonedTitle: string;
  abandonedSubtitle: (found: number, total: number) => string;
  timeUpTitle: string;
  zoomIn: string;
  zoomOut: string;
  resetView: string;
  answersTableTitle: string;
  foundLabel: string;
  missedLabel: string;
  remainingLabel: string;
  dromHiddenLabel: string;
  innerRingHiddenLabel: string;
  // Account & Auth
  accountLoginButton: string;
  accountProfileButton: string;
  closeModal: string;
  guestModeBadge: string;
  guestModeHint: string;
  apiOfflineMessage: string;
  tabLogin: string;
  tabRegister: string;
  usernameLabel: string;
  usernameRegisterLabel: string;
  usernamePlaceholder: string;
  usernameHint: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  passwordHint: string;
  confirmPasswordLabel: string;
  showPasswordAria: string;
  hidePasswordAria: string;
  submitLogin: string;
  submitRegister: string;
  submitting: string;
  errorPasswordsMismatch: string;
  errorUsernameTaken: string;
  errorInvalidCredentials: string;
  errorInvalidUsername: string;
  errorInvalidPassword: string;
  errorIncorrectPassword: string;
  errorGeneric: string;
  // Profile & Results
  profileTitle: string;
  memberSince: (date: string) => string;
  logoutButton: string;
  tabBestScores: string;
  tabHistory: string;
  tabDangerZone: string;
  statTotalGames: string;
  statQuizzesPlayed: string;
  statPerfectRuns: string;
  noResultsYet: string;
  colQuiz: string;
  colBestScore: string;
  colScore: string;
  colTime: string;
  colMode: string;
  colAttempts: string;
  colDate: string;
  // Result saving status
  resultSaving: string;
  resultSaved: string;
  resultSaveError: string;
  resultGuestHint: string;
  // Delete Account
  dangerZoneTitle: string;
  dangerZoneDesc: string;
  deleteAccountTrigger: string;
  deleteConfirmTitle: string;
  deleteConfirmDesc: string;
  deleteConfirmPasswordLabel: string;
  deleteConfirmCheckbox: string;
  deleteConfirmAction: string;
  cancelAction: string;
}

export const TRANSLATIONS: Record<Language, UITranslations> = {
  fr: {
    appName: 'GeoAtlas',
    tagline: 'Cartographie vectorielle interactive — testez votre maîtrise géographique.',
    catalogLabel: 'MODULES CARTOGRAPHIQUES',
    modulesAvailable: (count: number) => `${count} MODULES`,
    themeLight: 'Clair',
    themeDark: 'Sombre',
    toggleThemeAria: 'Basculer le thème clair ou sombre',
    filterAll: 'Tous',
    filterWorld: 'Monde',
    filterFrance: 'France',
    searchPlaceholder: 'Filtrer un module...',
    noQuizzesFound: 'Aucun module ne correspond à votre filtre.',
    territoriesCount: (count: number) => `${count} UNITÉS`,
    playQuiz: 'Lancer',
    backToHome: 'Index',
    inputPlaceholder: 'Saisir un territoire...',
    inputPlaceholderCodes: 'Saisir un nom et son numéro...',
    inputPlaceholderDeptName: 'Nom du département...',
    inputPlaceholderDeptCode: 'N° (01, 2A...)',
    deptNameInputAria: 'Nom du département',
    deptCodeInputAria: 'Numéro du département',
    alreadyFound: (name: string) => `${name} déjà validé`,
    timerModeStopwatch: 'Chrono',
    timerModeCountdown: 'Rebours',
    timerModeUnlimited: 'Libre',
    giveUp: 'Abandonner',
    playAgain: 'Relancer',
    victoryTitle: 'SESSION COMPLÈTE',
    victorySubtitle: (time: string, total: number) =>
      `${total} / ${total} territoires validés — durée : ${time}.`,
    abandonedTitle: 'SESSION TERMINÉE',
    abandonedSubtitle: (found: number, total: number) =>
      `Score final : ${found} / ${total} territoires validés.`,
    timeUpTitle: 'TEMPS ÉCOULÉ',
    zoomIn: 'Zoomer',
    zoomOut: 'Dézoomer',
    resetView: 'Réinitialiser la vue',
    answersTableTitle: 'Registre des territoires',
    foundLabel: 'Validés',
    missedLabel: 'Manqués',
    remainingLabel: 'Restants',
    dromHiddenLabel: 'DROM',
    innerRingHiddenLabel: 'Petite Couronne',
    accountLoginButton: 'Connexion',
    accountProfileButton: 'Compte',
    closeModal: 'Fermer',
    guestModeBadge: 'MODE INVITÉ ACTIF',
    guestModeHint: 'Tous les quiz restent 100 % jouables sans compte. Connectez-vous uniquement pour archiver vos scores.',
    apiOfflineMessage: 'Connexion et création de compte désactivées',
    tabLogin: 'Connexion',
    tabRegister: 'Créer un compte',
    usernameLabel: 'Pseudo',
    usernameRegisterLabel: 'Pseudo (unique)',
    usernamePlaceholder: 'ex: cartographe_01',
    usernameHint: '3 à 24 caractères (lettres, chiffres, . _ -)',
    passwordLabel: 'Mot de passe',
    passwordPlaceholder: '••••••••',
    passwordHint: 'Minimum 8 caractères',
    confirmPasswordLabel: 'Confirmer le mot de passe',
    showPasswordAria: 'Afficher le mot de passe',
    hidePasswordAria: 'Masquer le mot de passe',
    submitLogin: 'Se connecter',
    submitRegister: 'Créer le compte',
    submitting: 'Traitement...',
    errorPasswordsMismatch: 'Les mots de passe ne correspondent pas.',
    errorUsernameTaken: 'Ce pseudo est déjà utilisé.',
    errorInvalidCredentials: 'Pseudo ou mot de passe invalide.',
    errorInvalidUsername: 'Pseudo invalide (3–24 car., lettres/chiffres/._-).',
    errorInvalidPassword: 'Le mot de passe doit contenir au moins 8 caractères.',
    errorIncorrectPassword: 'Mot de passe incorrect.',
    errorGeneric: 'Une erreur est survenue. Veuillez réessayer.',
    profileTitle: 'COMPTE UTILISATEUR',
    memberSince: (date: string) => `CRÉÉ LE ${date}`,
    logoutButton: 'Déconnexion',
    tabBestScores: 'Meilleurs scores',
    tabHistory: 'Historique',
    tabDangerZone: 'Paramètres',
    statTotalGames: 'PARTIES',
    statQuizzesPlayed: 'MODULES',
    statPerfectRuns: '100 %',
    noResultsYet: 'Aucune partie enregistrée pour le moment. Terminez un quiz pour alimenter votre historique.',
    colQuiz: 'Module',
    colBestScore: 'Record',
    colScore: 'Score',
    colTime: 'Temps',
    colMode: 'Mode',
    colAttempts: 'Essais',
    colDate: 'Date',
    resultSaving: 'SAUVEGARDE...',
    resultSaved: 'RÉSULTAT SAUVEGARDÉ',
    resultSaveError: 'SAUVEGARDE INDISPONIBLE',
    resultGuestHint: 'Mode invité — connectez-vous pour enregistrer vos scores.',
    dangerZoneTitle: 'SUPPRESSION DU COMPTE',
    dangerZoneDesc:
      'Cette action supprime définitivement votre compte ainsi que l’intégralité de votre historique de parties.',
    deleteAccountTrigger: 'Supprimer mon compte',
    deleteConfirmTitle: 'CONFIRMER LA SUPPRESSION',
    deleteConfirmDesc:
      'Action irréversible. Saisissez votre mot de passe et confirmez pour effacer votre compte et tous vos résultats.',
    deleteConfirmPasswordLabel: 'Mot de passe actuel',
    deleteConfirmCheckbox: 'Je comprends que mon compte et tous mes résultats seront supprimés définitivement.',
    deleteConfirmAction: 'Supprimer définitivement',
    cancelAction: 'Annuler',
  },
  en: {
    appName: 'GeoAtlas',
    tagline: 'Interactive vector cartography — benchmark your geographical knowledge.',
    catalogLabel: 'CARTOGRAPHIC MODULES',
    modulesAvailable: (count: number) => `${count} MODULES`,
    themeLight: 'Light',
    themeDark: 'Dark',
    toggleThemeAria: 'Toggle light or dark theme',
    filterAll: 'All',
    filterWorld: 'World',
    filterFrance: 'France',
    searchPlaceholder: 'Filter modules...',
    noQuizzesFound: 'No modules match your current filter.',
    territoriesCount: (count: number) => `${count} UNITS`,
    playQuiz: 'Launch',
    backToHome: 'Index',
    inputPlaceholder: 'Enter territory name...',
    inputPlaceholderCodes: 'Enter name and code...',
    inputPlaceholderDeptName: 'Department name...',
    inputPlaceholderDeptCode: 'Code (01, 2A...)',
    deptNameInputAria: 'Department name',
    deptCodeInputAria: 'Department number',
    alreadyFound: (name: string) => `${name} already validated`,
    timerModeStopwatch: 'Stopwatch',
    timerModeCountdown: 'Countdown',
    timerModeUnlimited: 'Free',
    giveUp: 'End Run',
    playAgain: 'Restart',
    victoryTitle: 'RUN COMPLETE',
    victorySubtitle: (time: string, total: number) =>
      `${total} / ${total} territories validated — time: ${time}.`,
    abandonedTitle: 'RUN ENDED',
    abandonedSubtitle: (found: number, total: number) =>
      `Final score: ${found} / ${total} territories validated.`,
    timeUpTitle: 'TIME EXPIRED',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resetView: 'Reset map view',
    answersTableTitle: 'Territory Registry',
    foundLabel: 'Validated',
    missedLabel: 'Missed',
    remainingLabel: 'Remaining',
    dromHiddenLabel: 'DROM',
    innerRingHiddenLabel: 'Inner Ring',
    accountLoginButton: 'Sign in',
    accountProfileButton: 'Account',
    closeModal: 'Close',
    guestModeBadge: 'GUEST MODE ACTIVE',
    guestModeHint: 'All quizzes remain 100% playable without an account. Sign in only if you want to archive your results.',
    apiOfflineMessage: 'Sign in and account creation disabled',
    tabLogin: 'Sign in',
    tabRegister: 'Create account',
    usernameLabel: 'Username',
    usernameRegisterLabel: 'Username (unique)',
    usernamePlaceholder: 'e.g. cartographer_01',
    usernameHint: '3–24 characters (letters, digits, . _ -)',
    passwordLabel: 'Password',
    passwordPlaceholder: '••••••••',
    passwordHint: 'Minimum 8 characters',
    confirmPasswordLabel: 'Confirm password',
    showPasswordAria: 'Show password',
    hidePasswordAria: 'Hide password',
    submitLogin: 'Sign in',
    submitRegister: 'Create account',
    submitting: 'Processing...',
    errorPasswordsMismatch: 'Passwords do not match.',
    errorUsernameTaken: 'This username is already taken.',
    errorInvalidCredentials: 'Invalid username or password.',
    errorInvalidUsername: 'Invalid username (3–24 chars, letters/digits/._-).',
    errorInvalidPassword: 'Password must be at least 8 characters.',
    errorIncorrectPassword: 'Incorrect password.',
    errorGeneric: 'An error occurred. Please try again.',
    profileTitle: 'USER ACCOUNT',
    memberSince: (date: string) => `CREATED ${date}`,
    logoutButton: 'Sign out',
    tabBestScores: 'Best scores',
    tabHistory: 'History',
    tabDangerZone: 'Settings',
    statTotalGames: 'RUNS',
    statQuizzesPlayed: 'MODULES',
    statPerfectRuns: '100%',
    noResultsYet: 'No recorded runs yet. Complete or end a quiz to log your results.',
    colQuiz: 'Module',
    colBestScore: 'Best',
    colScore: 'Score',
    colTime: 'Time',
    colMode: 'Mode',
    colAttempts: 'Runs',
    colDate: 'Date',
    resultSaving: 'SAVING...',
    resultSaved: 'RESULT SAVED',
    resultSaveError: 'SAVE UNAVAILABLE',
    resultGuestHint: 'Guest mode — sign in to save your scores.',
    dangerZoneTitle: 'DELETE ACCOUNT',
    dangerZoneDesc:
      'This permanently deletes your account and all saved quiz results.',
    deleteAccountTrigger: 'Delete my account',
    deleteConfirmTitle: 'CONFIRM ACCOUNT DELETION',
    deleteConfirmDesc:
      'This action cannot be undone. Enter your password and confirm to permanently remove your account and all results.',
    deleteConfirmPasswordLabel: 'Current password',
    deleteConfirmCheckbox: 'I understand that my account and all saved results will be permanently deleted.',
    deleteConfirmAction: 'Delete permanently',
    cancelAction: 'Cancel',
  },
};

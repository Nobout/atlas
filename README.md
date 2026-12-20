# GeoAtlas Quiz

Application web de quiz géographiques 2D sur cartes vectorielles SVG interactives (Monde, continents, Régions de France + DROM, Départements de France par noms et/ou codes), bilingue FR/EN, mode Clair/Sombre, avec esthétique **factory minimaliste & moderne** et backend optionnel **Express + TypeScript + `node:sqlite`** (intégré à Node.js 24, aucune compilation native requise).

## Fonctionnalités

- **10 modules 2D SVG interactifs** : Monde (197 pays dont les micro-États souverains en pastilles), 6 continents, 18 Régions de France (13 métropolitaines + 5 DROM en encart), 101 Départements de France (noms seuls ou noms + codes).
- **Moteur de validation tolérant FR/EN** : normalisation des accents/ligatures/ponctuation, tolérance Levenshtein adaptative selon la longueur, table d'exclusions anti-faux-positifs.
- **100 % jouable sans compte (mode invité)** : les comptes servent uniquement à enregistrer ses scores et consulter son historique / ses meilleurs résultats par module.
- **Comptes & persistance SQLite3** : inscription, connexion, déconnexion, sauvegarde automatique en fin de partie (victoire ou abandon), suppression définitive du compte avec suppression en cascade (`ON DELETE CASCADE`) des résultats.

## Configuration locale

1. Installer les dépendances :
   ```bash
   npm install
   ```
2. Copier le fichier d'environnement exemple et définir un `JWT_SECRET` fort :
   ```bash
   cp .env.example .env
   ```

## Commandes de développement & build

| Commande | Description |
| --- | --- |
| `npm run dev:full` | Lance le frontend Vite (`:5173`) et l'API Express + SQLite3 (`:3001`) en parallèle |
| `npm run dev` | Lance uniquement le frontend Vite (mode invité ou proxy `/api` vers `:3001`) |
| `npm run dev:server` | Lance uniquement le backend API en mode watch (`tsx`) |
| `npm run build` | Compile le frontend TypeScript + Vite dans `docs/` (`base: './'`) |
| `npm run build:server` | Compile le backend TypeScript dans `server/dist/` |
| `npm run build:all` | Compile frontend (`docs/`) + backend (`server/dist/`) |
| `npm run start:server` | Démarre le backend compilé (`node server/dist/index.js`) |
| `npm run typecheck` | Vérifie les types TypeScript (front + back) sans émettre de fichiers |
| `npm run lint` | Lance Oxlint sur le code source |

## API REST (`server/`)

- `GET /api/health` — État du serveur
- `POST /api/auth/register` — Création de compte (`username`, `password`)
- `POST /api/auth/login` — Connexion par pseudo (`username`, `password` ; cookie `HttpOnly` signé JWT HS256)
- `POST /api/auth/logout` — Déconnexion
- `GET /api/auth/me` — Utilisateur courant
- `DELETE /api/auth/account` — Suppression définitive du compte (confirmation mot de passe + cascade SQLite3 sur `quiz_results`)
- `POST /api/results` — Enregistrer un résultat de partie
- `GET /api/results` — Historique et meilleurs scores par quiz

## GitHub Pages (statique) vs Serveur local SQLite3

- **GitHub Pages (`docs/`)** : `npm run build` génère un site 100 % statique dans `docs/` avec `base: './'`. GitHub Pages ne peut pas exécuter de serveur Node.js ni de base SQLite3 : sur GitHub Pages, le site détecte automatiquement l'absence d'API et fonctionne intégralement en **mode invité** (sans erreur bloquante).
- **Serveur local / hébergement Node.js** : en lançant `npm run dev:full` (développement) ou `npm run start:server` derrière un serveur web/reverse proxy, les routes `/api/*` sont actives et stockent comptes et résultats dans la base SQLite3 locale (`server/data/atlas.sqlite`, ignorée par Git).

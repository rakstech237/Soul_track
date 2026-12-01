# SoulTrack

SoulTrack est une application web de suivi des visiteurs et des membres d'une église. Le dépôt contient une interface React/Vite, une API Express avec une base SQLite et un prototype de bot WhatsApp séparé.

## Prérequis

- Node.js 20.19+ (branche 20) ou 22.12+
- npm
- Les outils de compilation natifs si SQLite ou bcrypt doit être compilé sur votre système

## Démarrer en local

### Backend

```bash
cd backend
npm ci
cp .env.example .env
```

Dans `backend/.env`, remplacez `JWT_SECRET` par une clé aléatoire. Par exemple :

```bash
openssl rand -hex 32
```

Ne partagez pas cette clé et ne la mettez pas dans le dépôt. Puis démarrez le serveur :

```bash
npm start
```

L'API répond par défaut sur `http://localhost:5000`.

### Frontend

Dans un autre terminal :

```bash
cd react-app
npm ci
cp .env.example .env
npm run dev
```

L'interface Vite affiche l'adresse locale à ouvrir, par défaut `http://localhost:5173`. La variable `VITE_API_URL` configure l'adresse de l'API. Les valeurs `VITE_*` sont publiques dans le navigateur : n'y placez jamais de secret.

### Bot WhatsApp de test

Le bot est séparé du frontend et du backend dans `whatsapp-bot/`. Baileys utilise une session WhatsApp Web non officielle : gardez cette version sur un numéro de test dédié. Elle est limitée aux numéros listés dans `WHATSAPP_ALLOWED_RECIPIENTS`.

```bash
cd whatsapp-bot
npm ci
cp .env.example .env
```

Configurez `BOT_SHARED_SECRET` avec la même valeur que `WHATSAPP_BOT_SHARED_SECRET` dans `backend/.env`, remplacez le numéro d'exemple par votre numéro de test au format international, puis démarrez le bot :

```bash
npm start
```

Scannez le QR code avec WhatsApp > Appareils connectés. L'application n'envoie le message de bienvenue que si la case de consentement WhatsApp du visiteur est cochée. Une seule relance est programmée trois jours après; toute réponse l'annule, et `STOP` bloque les messages suivants vers ce numéro.

Le bot annonce qu'il s'agit d'un assistant automatique. Il ne conserve ni le texte des conversations entrantes ni de dataset de conversation; le numéro, le message de relance programmé et l'état d'envoi/désinscription sont stockés localement dans `whatsapp-bot/data/`. Ce fichier et la session Baileys sont ignorés par Git; protégez-les comme des données privées.

## Tests et contrôles

```bash
cd backend
npm test
```

```bash
cd react-app
npm run lint
npm run build
```

```bash
cd whatsapp-bot
npm test
```

## API principale

Les routes de données nécessitent un jeton Bearer obtenu lors de la connexion.

- `POST /api/auth/register` et `POST /api/auth/login`
- `PATCH /api/auth/password`
- `GET /api/dashboard/stats` et `GET /api/dashboard/alerts`
- `GET|POST /api/visitors`, ainsi que les opérations sur `/api/visitors/:id`
- `POST /api/visitors/:id/convert` pour convertir un visiteur en membre
- `GET|POST /api/members`, ainsi que les opérations sur `/api/members/:id`
- `GET|PATCH /api/church/profile`

Chaque enregistrement de visiteur ou de membre est associé à l'église du jeton connecté.

## Limites actuelles

L'envoi WhatsApp avec Baileys 7 RC est un prototype non officiel réservé aux numéros de test; il ne constitue pas un déploiement de production et peut être bloqué par WhatsApp. Pour la production, préférez la WhatsApp Business Platform officielle et ses règles de consentement et de modèles de messages.

Les réglages de notifications sont enregistrés uniquement dans le navigateur. L'application n'envoie pas de SMS ou d'e-mails, ne téléverse pas de photos et ne fournit pas de récupération de mot de passe par e-mail. Ces fonctions nécessitent des choix de fournisseur et une configuration supplémentaire.

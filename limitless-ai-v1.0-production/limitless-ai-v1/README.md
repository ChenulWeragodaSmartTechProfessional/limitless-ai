# Limitless AI v1.0.0

**One AI. Unlimited Possibilities.** A responsive, serverless AI workspace for chat, research, coding, writing, learning, and text-based agent workflows.

> This is a production-oriented starter application, not a hosted service. You must create and configure your own Firebase and AI provider accounts. Live authentication, database sync, and AI requests cannot be verified without your credentials.

## Features

- Responsive dark/light interface with mobile sidebar.
- AI Chat with conversation creation, local history, copy response, and optional signed-in cloud sync.
- Research mode with optional Tavily web search snippets and source links. If search is not configured or unavailable, it clearly proceeds without search citations.
- Coding, writing, and learning modes with specialized system instructions.
- AI Agents create a plan and produce text-based work. They do not operate external services and explicitly disclose that limitation.
- Gemini and OpenRouter provider abstraction; server-side keys only.
- Firebase email/password and Google authentication; user-owned Firestore conversations.
- Central environment-variable catalogue and Netlify deployment configuration.
- Request validation, 64 KB request cap, bounded message/history sizes, server-side Firebase ID-token verification, best-effort per-instance user rate limiting (30 requests/minute), provider error mapping, request timeouts, safe output handling, and security headers.

## Architecture

- `public/`: static HTML/CSS/ES modules.
- `netlify/functions/`: serverless API endpoints (`chat`, `agent`, `public-config`) and shared provider logic.
- `firebase.rules`: user-scoped Firestore rules.
- `config/env.js`: canonical environment variable catalogue.
- `tests/` and `scripts/`: automated checks.

The browser calls Netlify Functions. Gemini/OpenRouter/Tavily secrets are read only in the Functions runtime. Firebase web configuration is public project configuration and is returned by `public-config`; it is not an AI provider secret. Firebase Authentication and Firestore rules enforce private user data access. The AI Functions require a Firebase ID token and validate it server-side through Firebase Identity Toolkit before processing requests.

## Requirements

- GitHub account (free tier is sufficient).
- Netlify account (free tier can host the static site and Functions within its plan limits).
- Firebase project (Spark/free tier for basic Authentication and Firestore usage, subject to Firebase quotas and current terms).
- At least one AI provider API key: [Google AI Studio](https://aistudio.google.com/app/apikey) or [OpenRouter](https://openrouter.ai/keys). Provider model usage and free availability/quotas are controlled by those providers and can change; do not assume unlimited free inference.
- Optional Tavily API key for research search: [Tavily](https://tavily.com/).

No local AI model is required.

## Environment configuration — one place

The complete variable list and safe examples are in `.env.example` and `.env.production.example`. `config/env.js` is the variable-name catalogue. Netlify production Functions read variables from Netlify's environment settings.

| Variable | Purpose | Secret? |
|---|---|---|
| `FIREBASE_API_KEY` | Firebase web app config | No (public identifier) |
| `FIREBASE_AUTH_DOMAIN` | Firebase Auth domain | No |
| `FIREBASE_PROJECT_ID` | Firebase project | No |
| `FIREBASE_STORAGE_BUCKET` | Firebase storage bucket | No |
| `FIREBASE_MESSAGING_SENDER_ID` | Firebase sender ID | No |
| `FIREBASE_APP_ID` | Firebase app ID | No |
| `GEMINI_API_KEY` | Gemini server API key | **Yes** |
| `GEMINI_MODEL` | Gemini model name | No |
| `OPENROUTER_API_KEY` | OpenRouter server API key | **Yes** |
| `OPENROUTER_MODEL` | OpenRouter model slug | No |
| `DEFAULT_AI_PROVIDER` | `gemini` or `openrouter` | No |
| `TAVILY_API_KEY` | Optional research search key | **Yes** |
| `TAVILY_SEARCH_DEPTH` | `basic` or provider-supported depth | No |
| `APP_URL` | Deployed app URL | No |
| `APP_ENV` | Environment label | No |

### Local development (Windows CMD)

1. Install Node.js 20+ and Git.
2. Install the Netlify CLI:

```cmd
npm install -g netlify-cli
```

3. Extract the project ZIP and open CMD in the `limitless-ai-v1` folder.
4. Open the included `.env` file (it contains safe placeholders only) and add your local values:

```cmd
notepad .env
```

If you deleted it, recreate it with `copy .env.example .env`.

5. Add at least one AI provider key and all six Firebase web config values if you want auth/cloud history. Never commit `.env`.
6. Start the local Netlify environment:

```cmd
netlify dev
```

Open `http://localhost:8888`. Netlify CLI loads `.env` for local Functions development. Do not use a static file server; it will not run the Functions.

### Firebase setup

1. Open [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Add a Web App in Project Overview > Project settings. Copy the six web config values into `.env` locally and into Netlify's environment variables for production.
3. In Authentication > Sign-in method, enable **Email/Password** and **Google**. Configure the authorized domains to include your Netlify site domain and any custom domain.
4. In Firestore Database, create a database (production mode recommended).
5. Publish the rules in `firebase.rules`. With Firebase CLI installed and authenticated, run from the project folder:

```cmd
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only firestore:rules
```

If the Firebase CLI asks for a rules file, configure `firebase.json` as shown below or paste the contents of `firebase.rules` into Firestore Rules in the console and Publish.

Optional `firebase.json`:

```json
{
  "firestore": { "rules": "firebase.rules" }
}
```

Firestore rules limit conversation reads/writes to the authenticated owner. The app stores up to 200 messages per conversation document. Review rules before extending the data model.

### AI provider setup

- Gemini: create a key in Google AI Studio; set `GEMINI_API_KEY` and optionally `GEMINI_MODEL`.
- OpenRouter: create a key; set `OPENROUTER_API_KEY` and optionally `OPENROUTER_MODEL` (for example `openai/gpt-4o-mini`).
- Set `DEFAULT_AI_PROVIDER=gemini` or `openrouter`.
- The user can switch providers in the chat composer. A model override is optional.
- Research web search is optional. Set `TAVILY_API_KEY` to enable it. The app only cites links returned by that configured search request; it does not fabricate citations.

## Netlify production deployment

**Important:** a local `.env` file does not automatically configure Netlify production. Production Functions cannot read your computer's local `.env` after deployment.

1. Push the extracted project to a new GitHub repository. Example CMD commands:

```cmd
git init
git add .
git commit -m "Initial Limitless AI v1.0"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/limitless-ai.git
git push -u origin main
```

2. In Netlify, choose **Add new site > Import an existing project**, connect GitHub, and select the repository.
3. Netlify should detect `netlify.toml`. Confirm publish directory `public` and Functions directory `netlify/functions`.
4. Open **Site configuration > Environment variables** and add every required variable from `.env.production.example`. Copy values from Firebase and your provider accounts. Add private AI/search keys only in this server-side settings area. Do not add provider secrets to `VITE_*`, `NEXT_PUBLIC_*`, HTML, or browser JavaScript variables.
5. Trigger **Deploy site**. After changing environment variables, trigger a new deploy so Functions receive the updated configuration.
6. Add your deployed Netlify hostname to Firebase Authentication's authorized domains. Verify your custom domain there too if used.
7. Open the site, sign in, and test a short AI prompt.

### Redeploy

Push a commit to the connected GitHub branch, or choose **Deploys > Trigger deploy** in Netlify. After environment-variable changes, trigger a fresh deploy.

## Troubleshooting

- **`Gemini is not configured` / `OpenRouter is not configured`:** add the matching API key in Netlify environment variables, then redeploy.
- **Invalid key / 401 or 403:** verify key, project, provider billing/eligibility, and model access.
- **429:** provider quota/rate limit; wait or check provider quota. The app does not bypass provider limits.
- **Firebase not configured:** set all six `FIREBASE_*` values in Netlify and redeploy.
- **Google sign-in domain error:** add the deployed domain to Firebase Authentication > Settings > Authorized domains.
- **Permission denied in Firestore:** publish `firebase.rules`, confirm the user is signed in, and verify the app uses the same Firebase project.
- **Function 404 locally:** run `netlify dev`, not a basic static server.
- **Function 404 in production:** check Netlify Functions deployment and the configured Functions directory.
- **Research has no sources:** configure Tavily; search is optional and can fail independently.

## Security notes and limitations

- Provider API keys never enter frontend JavaScript. The `public-config` endpoint returns only Firebase web config fields.
- Firebase web API keys are public identifiers; protect data with Firebase Auth, Firestore rules, and Firebase's recommended API restrictions.
- The included abuse protection is a useful baseline, not comprehensive production abuse prevention. Functions verify Firebase ID tokens using the Firebase Identity Toolkit REST API and apply a best-effort in-memory limit of 30 requests per user per minute per warm function instance. Serverless instances do not share this memory, so the limit is not globally enforceable. Before a high-traffic public launch, add distributed per-user/IP rate limiting backed by a shared store, monitoring, budget alerts, bot protection, and operational alerting.
- Netlify Functions do not implement token streaming in this version; responses are returned after provider completion.
- Agent actions are text-only. No external service, email, calendar, or filesystem actions are performed.
- Chat history is saved locally for signed-in users; signed-in history syncs to Firestore. AI requests require Firebase sign-in. Local browser storage is not encrypted and should not be used on shared devices.
- Provider free tiers, model names, pricing, and quotas change. Confirm current provider terms before deployment.

## Tests and verification

Run:

```cmd
npm test
npm run check
```

See `docs/TEST-REPORT.md` for the actual automated checks run while packaging. Tests do not claim live Firebase, Netlify, or AI-provider integration success.

## Project layout

```text
limitless-ai-v1/
  public/index.html
  public/assets/css/app.css
  public/assets/js/app.js
  netlify/functions/chat.js
  netlify/functions/agent.js
  netlify/functions/public-config.js
  netlify/functions/_shared.js
  config/env.js
  scripts/check-project.js
  tests/project.test.js
  docs/DEPLOYMENT.md
  docs/TEST-REPORT.md
  .env.example
  .env.production.example
  .gitignore
  firebase.rules
  netlify.toml
  package.json
  README.md
```

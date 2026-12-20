# Deployment checklist

1. Create Firebase project, web app, Firestore database, and enable Email/Password + Google sign-in.
2. Publish `firebase.rules` and authorize your Netlify domain in Firebase Auth.
3. Push the project to GitHub.
4. Import the repository in Netlify. `netlify.toml` sets `public` and `netlify/functions`.
5. Add all production variables from `.env.production.example` in Netlify Site configuration > Environment variables.
6. Keep `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, and `TAVILY_API_KEY` private. Do not add them to frontend code.
7. Deploy/redeploy and test auth, cloud history, and AI requests using your own credentials.

Production environment mapping: every variable in `.env.production.example` is entered using the exact same name in Netlify. A local `.env` file is not uploaded and does not configure production.

AI Functions verify Firebase ID tokens before processing requests and apply best-effort per-instance rate limiting. Before a high-traffic public launch, add distributed per-user/IP rate limiting backed by a shared store, monitoring, budget alerts, and bot protection.

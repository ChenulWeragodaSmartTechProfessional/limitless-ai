# Test report — Limitless AI 1.0.0

Packaging verification was run with Node.js v22.16.0 and npm 10.9.2.

## Automated checks actually performed

- `npm test`: **10 tests passed, 0 failed**. Covered required files, JSON body parsing, malformed JSON rejection, 64 KB request-size rejection, empty/oversized message rejection, unsupported provider rejection, frontend private-key scan, `.env` gitignore rule, and unauthenticated request rejection.
- `npm run check`: **passed**. Verified 13 required project files, syntax-checked 7 JavaScript files with `node --check`, checked Netlify publish/functions paths, `.env` ignore rule, and scanned frontend JavaScript for provider API key assignments.
- All source files required for the project were included in the generated ZIP and ZIP integrity was checked after creation.

## Not performed

- Live Netlify deployment or production Function invocation.
- Firebase Authentication sign-up/sign-in with a real project.
- Firestore emulator/production security-rule evaluation (Firebase CLI/emulator not available in this packaging environment).
- Gemini/OpenRouter requests with valid API keys.
- Tavily search with a valid key.
- Browser automation, visual regression, accessibility audit, or real-device responsive testing.

## External setup still required

Firebase project/web app, enabled authentication providers, Firestore database and published rules; at least one AI provider API key; optional Tavily key; Netlify site and production environment variables; GitHub repository. Refer to `README.md`.

## Known production hardening gap

AI Functions verify Firebase ID tokens and apply a best-effort in-memory limit of 30 requests per user per minute per warm function instance. Serverless instances do not share memory, so this is not a globally enforceable abuse-control system. Before a high-traffic public launch, add distributed per-user/IP rate limiting, monitoring, budget alerts, and bot protection.

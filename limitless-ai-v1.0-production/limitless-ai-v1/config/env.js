// Central catalogue of environment variables. Private provider keys are read only by Functions.
export const ENV = Object.freeze({
  firebase: ['FIREBASE_API_KEY','FIREBASE_AUTH_DOMAIN','FIREBASE_PROJECT_ID','FIREBASE_STORAGE_BUCKET','FIREBASE_MESSAGING_SENDER_ID','FIREBASE_APP_ID'],
  server: ['GEMINI_API_KEY','GEMINI_MODEL','OPENROUTER_API_KEY','OPENROUTER_MODEL','DEFAULT_AI_PROVIDER','TAVILY_API_KEY','TAVILY_SEARCH_DEPTH','APP_URL','APP_ENV']
});

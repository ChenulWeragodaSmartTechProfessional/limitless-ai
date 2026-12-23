const MAX_BODY = 64 * 1024;

const rateBuckets = new Map();
export async function authenticate(event) {
  const headers = event.headers || {};
  const authHeader = headers.authorization || headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) throw Object.assign(new Error('Sign in to use AI features.'), { statusCode: 401 });
  const apiKey = process.env.FIREBASE_API_KEY;
  if (!apiKey) throw Object.assign(new Error('Firebase is not configured. Add FIREBASE_API_KEY in Netlify environment variables.'), { statusCode: 503 });
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: match[1] }), signal: AbortSignal.timeout(10000)
  });
  const data = await response.json().catch(() => ({}));
  const uid = data?.users?.[0]?.localId;
  if (!response.ok || !uid) throw Object.assign(new Error('Your sign-in session is invalid or expired. Sign in again.'), { statusCode: 401 });
  const now = Date.now();
  const bucket = rateBuckets.get(uid);
  if (!bucket || now - bucket.startedAt >= 60000) rateBuckets.set(uid, { startedAt: now, count: 1 });
  else if (bucket.count >= 30) throw Object.assign(new Error('Request limit reached. Wait a minute and try again.'), { statusCode: 429 });
  else bucket.count++;
  if (rateBuckets.size > 5000) for (const [key, value] of rateBuckets) if (now - value.startedAt >= 60000) rateBuckets.delete(key);
  return { uid };
}
export function json(statusCode, payload) {
  return { statusCode, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: JSON.stringify(payload) };
}
export function readBody(event) {
  const raw = event.body || '';
  if (raw.length > MAX_BODY) throw Object.assign(new Error('Request is too large. Keep requests under 64 KB.'), { statusCode: 413 });
  let body;
  try { body = JSON.parse(raw || '{}'); } catch { throw Object.assign(new Error('Request body must be valid JSON.'), { statusCode: 400 }); }
  return body;
}
export function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('Invalid request.'), { statusCode: 400 });
  if (typeof body.message !== 'string' || !body.message.trim()) throw Object.assign(new Error('Enter a message first.'), { statusCode: 400 });
  if (body.message.length > 12000) throw Object.assign(new Error('Message is too long (12,000 character limit).'), { statusCode: 400 });
  if (!['gemini','openrouter'].includes(body.provider || process.env.DEFAULT_AI_PROVIDER || 'gemini')) throw Object.assign(new Error('Unsupported AI provider.'), { statusCode: 400 });
}
export async function callAI({ provider, model, messages, system }) {
  const p = provider || process.env.DEFAULT_AI_PROVIDER || 'gemini';
  const prompt = [{ role: 'system', content: system || 'You are Limitless AI, a helpful and honest assistant.' }, ...messages];
  if (p === 'gemini') {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw Object.assign(new Error('Gemini is not configured. Add GEMINI_API_KEY in Netlify environment variables.'), { statusCode: 503 });
    const chosen = model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const contents = prompt.filter(m => m.role !== 'system').map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content) }] }));
    const systemInstruction = prompt[0]?.content;
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosen)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: systemInstruction }] }, contents, generationConfig: { temperature: 0.7, maxOutputTokens: 4096 } }),
      signal: AbortSignal.timeout(55000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw providerError(response.status, data?.error?.message, 'Gemini');
    const text = data?.candidates?.[0]?.content?.parts?.map(x => x.text || '').join('');
    if (!text) throw Object.assign(new Error('Gemini returned an empty response. Try again.'), { statusCode: 502 });
    return text;
  }
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw Object.assign(new Error('OpenRouter is not configured. Add OPENROUTER_API_KEY in Netlify environment variables.'), { statusCode: 503 });
  const chosen = model || process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini';
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'HTTP-Referer': process.env.APP_URL || 'https://example.com', 'X-Title': 'Limitless AI' },
    body: JSON.stringify({ model: chosen, messages: prompt, temperature: 0.7, max_tokens: 4096 }), signal: AbortSignal.timeout(55000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw providerError(response.status, data?.error?.message, 'OpenRouter');
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw Object.assign(new Error('OpenRouter returned an empty response. Try again.'), { statusCode: 502 });
  return text;
}
function providerError(status, detail, name) {
  const message = status === 401 || status === 403 ? `${name} rejected the API key. Check the key in Netlify.` : status === 429 ? `${name} rate limit reached. Wait a moment and try again.` : status >= 500 ? `${name} is temporarily unavailable. Try again shortly.` : `${name} request failed: ${String(detail || 'Unknown provider error').slice(0, 300)}`;
  return Object.assign(new Error(message), { statusCode: status === 429 ? 429 : status >= 500 ? 503 : 502 });
}
export function handlerError(error) {
  console.error('[Limitless AI]', error?.message || error);
  return json(error.statusCode || 500, { error: error.statusCode ? error.message : 'The server could not complete this request. Please try again.' });
}

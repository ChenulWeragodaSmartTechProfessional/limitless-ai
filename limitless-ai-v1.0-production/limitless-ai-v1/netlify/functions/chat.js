import { json, readBody, validate, callAI, handlerError, authenticate } from './_shared.js';
export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });
  try {
    await authenticate(event);
    const body = readBody(event); validate(body);
    const provider = body.provider || process.env.DEFAULT_AI_PROVIDER || 'gemini';
    const messages = Array.isArray(body.history) ? body.history.slice(-20).filter(m => ['user','assistant'].includes(m?.role) && typeof m?.content === 'string').map(m => ({ role: m.role, content: m.content.slice(0, 12000) })) : [];
    messages.push({ role: 'user', content: body.message.trim() });
    let system = body.system || 'You are Limitless AI. Be accurate, useful, clear, and honest about uncertainty.';
    if (body.mode === 'research') system += ' Provide a structured research response. Distinguish verified facts from uncertainty. Never invent citations or sources.';
    if (body.mode === 'coding') system += ' Act as an expert software engineer. Explain assumptions and provide secure, maintainable code.';
    if (body.mode === 'writing') system += ' Help produce polished writing. Match the requested audience and tone.';
    if (body.mode === 'learning') system += ' Teach patiently, define terms, show steps, and include a short check-for-understanding when useful.';
    let researchSources = [];
    if (body.mode === 'research' && process.env.TAVILY_API_KEY) {
      try {
        const r = await fetch('https://api.tavily.com/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ api_key: process.env.TAVILY_API_KEY, query: body.message, search_depth: process.env.TAVILY_SEARCH_DEPTH || 'basic', max_results: 5, include_answer: false }), signal: AbortSignal.timeout(15000) });
        if (r.ok) {
          const d = await r.json(); researchSources = (d.results || []).slice(0,5).map(x => ({ title: x.title, url: x.url, content: String(x.content || '').slice(0,1200) }));
          if (researchSources.length) system += '\nUse the following web search snippets as source material. Cite only these URLs when relevant, and do not claim you read beyond the snippets:\n' + researchSources.map((s,i) => `[${i+1}] ${s.title} — ${s.url}\n${s.content}`).join('\n\n');
        }
      } catch (e) { console.warn('Optional research search unavailable:', e.message); }
    }
    const answer = await callAI({ provider, model: body.model, messages, system });
    return json(200, { answer, provider, model: body.model || (provider === 'gemini' ? process.env.GEMINI_MODEL : process.env.OPENROUTER_MODEL), sources: researchSources.map(({title,url}) => ({title,url})) });
  } catch (error) { return handlerError(error); }
};

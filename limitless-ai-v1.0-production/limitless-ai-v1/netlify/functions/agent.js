import { json, readBody, validate, callAI, handlerError, authenticate } from './_shared.js';
export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });
  try {
    await authenticate(event);
    const body = readBody(event); validate(body);
    const provider = body.provider || process.env.DEFAULT_AI_PROVIDER || 'gemini';
    const planText = await callAI({ provider, model: body.model, messages: [{ role: 'user', content: `Create a practical plan for this task: ${body.message}\nReturn 3-6 numbered steps. Do not claim to perform external actions.` }], system: 'You are an honest task-planning agent. Make a concise actionable plan.' });
    const result = await callAI({ provider, model: body.model, messages: [{ role: 'user', content: `Task: ${body.message}\n\nPlan:\n${planText}\n\nCarry out the parts you can complete entirely in this response. For anything requiring external access, credentials, or real-world action, explain that it was not executed. Format the outcome with completed work and remaining actions.` }], system: 'You are an execution assistant. You may only produce text in this response; you cannot operate external accounts or claim external actions were completed.' });
    return json(200, { plan: planText, result, executedExternally: false });
  } catch (error) { return handlerError(error); }
};

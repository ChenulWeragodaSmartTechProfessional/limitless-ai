import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readBody, validate } from '../netlify/functions/_shared.js';

test('required application and deployment files exist',()=>{
  for(const f of ['public/index.html','public/assets/css/app.css','public/assets/js/app.js','netlify/functions/chat.js','netlify/functions/agent.js','netlify/functions/public-config.js','firebase.rules','netlify.toml','.env.example','.env.production.example','README.md']) assert.ok(fs.existsSync(f),`${f} exists`);
});
test('readBody parses valid JSON',()=>assert.deepEqual(readBody({body:'{"message":"hello"}'}),{message:'hello'}));
test('readBody rejects malformed JSON',()=>assert.throws(()=>readBody({body:'not-json'}),/valid JSON/));
test('readBody rejects oversized payloads',()=>assert.throws(()=>readBody({body:'x'.repeat(65537)}),/too large/));
test('validate rejects empty messages',()=>assert.throws(()=>validate({message:'  '}),/Enter a message/));
test('validate rejects long messages',()=>assert.throws(()=>validate({message:'x'.repeat(12001)}),/12,000/));
test('validate rejects unsupported providers',()=>assert.throws(()=>validate({message:'hi',provider:'made-up'}),/Unsupported/));
test('frontend contains no private provider key values',()=>{
  const js=fs.readFileSync('public/assets/js/app.js','utf8');
  assert.doesNotMatch(js,/GEMINI_API_KEY\s*[:=]|OPENROUTER_API_KEY\s*[:=]/);
});
test('.env is ignored by git',()=>assert.match(fs.readFileSync('.gitignore','utf8'),/^\.env$/m));

test('AI authentication rejects requests without a bearer token', async()=>{
  const { authenticate } = await import('../netlify/functions/_shared.js');
  await assert.rejects(()=>authenticate({headers:{}}),/Sign in to use AI features/);
});

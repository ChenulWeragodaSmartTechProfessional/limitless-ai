import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const root = process.cwd();
const required = ['public/index.html','public/assets/css/app.css','public/assets/js/app.js','netlify/functions/chat.js','netlify/functions/agent.js','netlify/functions/public-config.js','netlify/functions/_shared.js','firebase.rules','netlify.toml','.env.example','.env.production.example','README.md','docs/TEST-REPORT.md'];
const missing = required.filter(f=>!fs.existsSync(path.join(root,f)));
if(missing.length){console.error('Missing files:',missing.join(', '));process.exit(1)}
const jsFiles = ['public/assets/js/app.js','netlify/functions/chat.js','netlify/functions/agent.js','netlify/functions/public-config.js','netlify/functions/_shared.js','config/env.js','scripts/check-project.js'];
for(const file of jsFiles){const r=spawnSync(process.execPath,['--check',file],{cwd:root,encoding:'utf8'});if(r.status!==0){console.error(file,r.stderr);process.exit(1)}}
const toml=fs.readFileSync(path.join(root,'netlify.toml'),'utf8');
if(!toml.includes('publish = "public"')||!toml.includes('functions = "netlify/functions"'))throw new Error('Netlify build paths are incorrect');
const ignore=fs.readFileSync(path.join(root,'.gitignore'),'utf8');if(!/^\.env$/m.test(ignore))throw new Error('.env is not ignored');
const frontend=fs.readFileSync(path.join(root,'public/assets/js/app.js'),'utf8');
if(/(?:GEMINI_API_KEY|OPENROUTER_API_KEY)\s*[:=]/.test(frontend))throw new Error('Possible private provider key exposed in frontend');
console.log(`Project check passed: ${required.length} required files, ${jsFiles.length} JavaScript syntax checks, Netlify paths, .env ignore, frontend secret scan.`);

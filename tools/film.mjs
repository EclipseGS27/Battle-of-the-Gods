// node tools/film.mjs out.png "look.html?god=Hastur" [w h]   Opens a page of the dev server and saves a picture once its title is "done".
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');
const jobs = []; for (let i = 2; i < process.argv.length; i += 2) jobs.push([process.argv[i], process.argv[i + 1]]);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(jobs.map(async ([out, url]) => { let dead = false; const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('console', (m) => { if (/error|warn/.test(m.type())) console.log(m.text().slice(0, 600)); }); p.on('pageerror', (e) => { console.log('PAGE', e.message); dead = true; }); await p.goto('http://localhost:5173/' + url); for (let i = 0; i < 300 && !dead && (await p.title()) !== 'done'; i++) await p.waitForTimeout(250); if (dead) return p.close(); const c = await p.$('canvas'); await c.screenshot({ path: out }); await p.close(); })); await b.close();

import { chromium } from 'playwright-core'; import fs from 'node:fs'; import { start } from './server.mjs';
fs.mkdirSync('shots', { recursive: true });
const S = await start(), b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [w, h, n] of [[390, 844, 'm'], [1440, 900, 'd']]) for (const l of n === 'm' ? ['ru', 'kk'] : ['ru']) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await c.newPage();
  await p.addInitScript(([u, l]) => { window.CM_API = { url: u, key: 'k' }; localStorage.setItem('cm-lang', JSON.stringify(l)); }, [S.url, l]);
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text()));
  await p.goto(S.url + '/'); await p.waitForTimeout(1800);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); }); await p.waitForTimeout(300);
  await p.screenshot({ path: `shots/${n}-${l}-home.jpg`, type: 'jpeg', quality: 70 });
  await p.screenshot({ path: `shots/${n}-${l}-full.jpg`, type: 'jpeg', quality: 60, fullPage: true });
}
await b.close(); process.exit(0);

// The bottom bar must answer after scrolling, also when the phone sends only a click and no pointer events (seen on iPhone).
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { start } from './server.mjs';
const S = await start(), b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
for (const calm of ['reduce', 'no-preference']) for (const lost of [false, true]) {
  const c = await b.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true, reducedMotion: calm }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  if (lost) await p.addInitScript(() => { for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(t, (e) => e.stopImmediatePropagation(), true); });
  await p.goto(S.url + '/?demo'); await p.waitForTimeout(1200);
  const on = () => p.evaluate(() => (document.querySelector('.sheet.on') || {}).id || ''), tap = async (s) => { const r = await p.locator('#nav ' + s).boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
  for (const y of [0, 420, 99999]) for (const id of ['menu', 'account', 'search', 'bag']) {
    await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(150);
    await tap(`[data-open=${id}]`); await p.waitForTimeout(900); assert.equal(await on(), id, `${id} at ${y}, pointer lost: ${lost}, ${calm}`);
    await tap(`[data-open=${id}]`); await p.waitForTimeout(800); assert.equal(await on(), '', `${id} closes at ${y}, pointer lost: ${lost}`);
  }
  await p.evaluate(() => scrollTo(0, 420)); await tap('[data-open=menu]'); await p.waitForTimeout(120); await tap('[data-open=menu]'); await p.waitForTimeout(900); assert.equal(await on(), 'menu', 'a nervous double tap keeps the menu open');
  await tap('[data-open=account]'); await p.waitForTimeout(900); assert.equal(await on(), 'account'); await c.close();
}
assert.deepEqual(errs, []); console.log('bottom bar passed'); await b.close(); process.exit(0);

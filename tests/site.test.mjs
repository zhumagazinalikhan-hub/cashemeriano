// A shop's whole path on a phone screen: apply, confirm email, wait, get approved, order, status, reorder.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { start } from './server.mjs';
fs.mkdirSync('shots', { recursive: true });
const S = await start(), b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), p = await c.newPage();
p.setDefaultTimeout(6000); const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript((u) => { window.CM_API = { url: u, key: 'k' }; }, S.url);
const shot = (n) => p.screenshot({ path: `shots/flow-${n}.png` }), sql = (q, a) => S.db.query(q, a), txt = (s) => p.locator(s).innerText();
const step = (m) => console.log('ok', m);
let ord = 0; const wide = async (n) => { const w = await p.evaluate(() => document.documentElement.scrollWidth); assert.ok(w <= 390, `${n}: page is ${w}px wide`); await shot(String(++ord).padStart(2, '0') + '-' + n); };

await p.goto(S.url); await p.waitForTimeout(1500); await wide('home'); assert.match(await txt('#hcopy'), /Мужская одежда оптом/); step('home');
// The glass bar: slide from the first item to the third and let go; a plain tap closes it again.
const box = await p.locator('#nav').boundingBox(), by = box.y + 30; await p.mouse.move(box.x + 40, by); await p.mouse.down(); await p.mouse.move(box.x + box.width / 2, by, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(700);
assert.equal(await p.locator('#menu.on').count(), 1); await p.locator('.nav [data-open=menu]').tap(); await p.waitForTimeout(700); assert.equal(await p.locator('.sheet.on').count(), 0); step('glass bar: slide and tap');
await p.click('#hcopy [data-go=shop]'); await p.waitForTimeout(400); assert.equal(await p.locator('#grid .gi').count(), 27); assert.ok(!(await txt('#grid')).includes('₸')); await wide('shop'); step('collection, no prices for visitors');
await p.click('#grid a[href="#p-01"]'); await p.waitForTimeout(400); await wide('product');
await p.click('#psel'); assert.equal(await p.locator('.qc').count(), 2); await p.locator('.qc').first().locator('[data-pack]').click(); await p.locator('.qc').first().locator('[data-s=M] [data-d="1"]').click(); await p.locator('.qc').nth(1).locator('[data-s=L] input').fill('5');
assert.match(await txt('#szt'), /18 шт/); await shot('q'); await p.click('#szadd'); assert.match(await txt('#psel'), /13 шт/i); step('sizes: pack, plus and typed number');
// Size advisor: numbers move, details change the answer, the size lands in the order sheet.
await p.click('#pfit'); await wide('fit-1'); await p.locator('#f-w').fill('78'); const s0 = await txt('.flv b'); await p.locator('#f-w').fill('105'); const s1 = await txt('.flv b'); assert.notEqual(s0, s1); await p.locator('#f-w').fill('82');
await p.click('[data-nx]'); const arm = () => txt('[data-p=arm] output'), a0 = await arm(); await p.click('[data-p=arm] [data-d="1"]'); assert.equal(parseInt(await arm()), parseInt(a0) + 1); await p.click('[data-p=hips] [data-lv="2"]'); await wide('fit-2');
await p.click('[data-nx]'); await p.click('[data-f="1"]'); await wide('fit-3'); await p.click('[data-nx]'); const got = await txt('.fres b'); await wide('fit-4'); await p.click('[data-tab="1"]'); assert.equal(await p.locator('#fit tr').count(), 6); await wide('fit-5'); await p.click('[data-tab="0"]');
await p.click('[data-add1]'); assert.equal(await p.locator('.qc').first().locator(`[data-s=${got}] input`).inputValue(), String({ S: 1, M: 4, L: 4, XL: 3, XXL: 1 }[got] + 1)); await p.click('#size [data-close]'); assert.match(await txt('#pfit'), new RegExp(got)); step('size advisor: ' + s0 + ', heavier ' + s1 + ', result ' + got);
await p.click('#top [data-open=bag]'); assert.equal(await p.locator('#bagl .ln').count(), 2); await wide('basket-visitor'); await p.click('#bagl [data-acc=up]');
await p.fill('[name=name]', 'Бутик Тест'); await p.fill('[name=bin]', '123'); await p.fill('[name=city]', 'Алматы'); await p.fill('[name=phone]', '+7 700 000 00 00'); await p.fill('[name=email]', 'shop@test.kz'); await p.fill('[name=password]', 'password1');
await p.click('#fup .btn'); assert.match(await txt('#fup .err'), /12 цифр/); await p.fill('[name=bin]', '1234 5678 9012'.replace(/ /g, '')); await wide('apply'); await p.click('#fup .btn');
await p.getByText('Подтвердите почту').waitFor(); assert.match(await txt('#accb'), /shop@test\.kz/); await wide('mail'); step('application, bad BIN refused, email asked');
await p.click('#accb [data-acc=in]'); await p.fill('[name=email]', 'shop@test.kz'); await p.fill('[name=password]', 'wrong'); await p.click('#fin .btn'); await p.getByText('Неверная почта').waitFor(); await p.fill('[name=password]', 'password1'); await p.click('#fin .btn'); await p.getByText('Сначала подтвердите').waitFor();
S.confirmed.add('shop@test.kz'); await p.click('#fin .btn'); await p.locator('#accb').getByText('Заявка на проверке').waitFor(); await wide('pending');
assert.equal((await sql('select * from shops')).rows[0].name, 'Бутик Тест'); step('sign-in, application saved after the email is confirmed');
await sql("update order_settings set min_order=500000, whatsapp='77000000000'"); await sql("update shops set status='approved', tier_code='partner'"); await p.reload(); await p.waitForTimeout(1500);
await p.click('#top [data-open=bag]'); await p.waitForTimeout(200); assert.match(await txt('#bagl'), /До минимального заказа/); assert.ok(await p.locator('#send').isDisabled()); await wide('basket-low'); step('approved: prices open, minimum holds the button');
await p.click('#bagl [data-ed="01"]'); await p.locator('.qc').first().locator('[data-pack]').click(); await p.click('#szadd'); await p.waitForTimeout(200); assert.ok(!(await p.locator('#send').isDisabled()));
await p.fill('#note', 'Позвоните до 18:00'); await wide('basket-ready');
// The answer is lost on the way back: the shop taps again and must not get two orders.
let cut = 1; await p.route('**/rpc/place_order', async (r) => { if (cut) { cut = 0; await r.fetch(); return r.abort(); } return r.continue(); });
await p.click('#send'); await p.getByText('Нет связи').waitFor(); await p.click('#send'); await p.getByText('отправлен').first().waitFor(); await wide('sent');
const o = (await sql('select * from orders')).rows; assert.equal(o.length, 1); assert.equal(o[0].pieces, 30); assert.equal(Number(o[0].total), 30 * 19200); assert.equal(o[0].comment, 'Позвоните до 18:00'); step('order saved once with the server price, even after a lost answer');
await p.click('#bagl [data-go=orders]'); await p.waitForTimeout(300); await sql("update orders set status='shipped'"); await p.reload(); await p.waitForTimeout(1500); assert.match(await txt('#ordw'), /В пути/); await wide('orders'); step('status comes back to the shop');
await p.locator('#ordw [data-re]').first().click(); await p.waitForTimeout(200); assert.equal(await p.locator('#bagl .ln').count(), 2); step('reorder');
await p.goto(S.url + '/#home'); await p.reload(); await p.waitForTimeout(1500); await wide('home-shop');
for (const l of ['1', '2']) { await p.click(`.hero [data-l="${l}"]`); await p.waitForTimeout(500); await wide('home-' + (l === '1' ? 'kk' : 'en')); await p.click('.nav [data-open=menu]'); await p.click('#mtabs [data-m="2"]'); await wide('menu-' + l); await p.waitForTimeout(500); await p.click('.nav [data-open=menu]'); }
await p.waitForTimeout(500); await p.click('.nav [data-open=account]'); await wide('account'); await p.click('[data-del]'); await p.click('[data-delyes]'); await p.waitForTimeout(700); assert.equal((await sql('select * from shops')).rows[0].email, null); step('three languages, account deletion');
assert.deepEqual(errs, []); console.log('site path passed'); await b.close(); process.exit(0);

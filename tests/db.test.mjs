import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { makeDb } from './db.mjs';
const { db, newUser, as } = await makeDb();
let n = 0;
const ok = async (name, f) => { await f(); n++; console.log('ok', name); };
const no = (p, re) => assert.rejects(p, re);
const A = (await newUser('a@shop.kz')).id, B = (await newUser('b@shop.kz')).id, M = (await newUser('m@cm.kz')).id, C = (await newUser('c@cm.kz')).id;
await db.query("insert into staff (user_id, role) values ($1,'manager'),($2,'content')", [M, C]);
const apply = (u, bin = '123456789012') => as(u, 'select apply_shop($1,$2,$3,$4,$5) r', ['Shop ' + u.slice(0, 4), bin, 'Алматы', '', '+7 700 000 00 00']);
const uid = (await db.query("select id from products where legacy_id='01'")).rows[0].id;
const place = (u, items, key = randomUUID()) => as(u, 'select place_order($1,$2,$3) r', [key, JSON.stringify(items), 'note']).then((r) => r[0].r);
const mine = (u) => as(u, 'select my_shop() r').then((r) => r[0].r);

await ok('visitor sees 27 pieces and no price anywhere', async () => {
  const [{ r }] = await as(null, 'select site_catalogue() r');
  assert.equal(r.products.length, 27); assert.ok(!/price|32000|19200/.test(JSON.stringify(r)));
  assert.equal((await as(null, 'select * from product_prices')).length, 0);
});
await ok('visitor cannot call shop functions or read tables', async () => {
  for (const q of ['select my_shop()', "select apply_shop('a','1','c','','p')", "select place_order(gen_random_uuid(),'[]')", 'select delete_my_account()', 'select * from shops', 'select * from orders', 'select * from order_settings']) await no(as(null, q), /permission denied/);
});
await ok('application: bad BIN refused, good one is pending without prices', async () => {
  await no(apply(A, '123'), /violates check/);
  await apply(A); const m = await mine(A); assert.equal(m.shop.status, 'pending'); assert.deepEqual(m.prices, {});
  await no(place(A, [{ uid, size: 'M', qty: 1 }]), /shop_not_approved/);
});
await ok('a shop cannot approve itself or touch tables', async () => {
  assert.equal((await as(A, "update shops set status='approved', tier_code='key_partner' returning id")).length, 0);
  assert.equal((await as(A, 'select * from shops')).length, 0);
  await no(as(A, "insert into shops (user_id,name,bin,city,phone) values (gen_random_uuid(),'xx','123456789012','cc','1234567')"), /permission denied/);
});
await ok('content manager cannot approve, manager can', async () => {
  assert.equal((await as(C, "update shops set status='approved', tier_code='partner' returning id")).length, 0);
  await no(as(M, "update shops set status='approved' returning id"), /violates check/);
  assert.equal((await as(M, "update shops set status='approved', tier_code='partner' where user_id=$1 returning id", [A])).length, 1);
});
await ok('approved shop gets its own tier only, raw price table stays closed', async () => {
  const m = await mine(A); assert.equal(Object.keys(m.prices).length, 27); assert.deepEqual(m.prices[uid].map(Number), [19200, 32000]);
  assert.ok(!/17600/.test(JSON.stringify(m))); assert.equal((await as(A, 'select * from product_prices')).length, 0);
});
await ok('re-applying does not reset an approved shop', async () => { await apply(A); assert.equal((await mine(A)).shop.status, 'approved'); });
let num;
await ok('order: server price, sizes merged, retry saved once', async () => {
  const key = randomUUID(), it = [{ uid, size: 'M', qty: 2, price: 1 }, { uid, size: 'M', qty: 1 }, { uid, size: 'L', qty: 4 }];
  num = (await place(A, it, key)).number; assert.equal((await place(A, it, key)).number, num);
  const m = await mine(A); assert.equal(m.orders.length, 1); assert.equal(Number(m.orders[0].total), 7 * 19200); assert.equal(m.orders[0].pieces, 7); assert.equal(m.orders[0].items.length, 2);
});
await ok('bad orders are refused', async () => {
  for (const q of [0, -3, 1000]) await no(place(A, [{ uid, size: 'M', qty: q }]), /bad_quantity/);
  await no(place(A, [{ uid, size: 'XXXL', qty: 1 }]), /item_unavailable/); await no(place(A, [{ uid: randomUUID(), size: 'M', qty: 1 }]), /item_unavailable/); await no(place(A, []), /empty_order/);
  await as(M, 'update order_settings set min_order=1000000'); await no(place(A, [{ uid, size: 'M', qty: 1 }]), /below_minimum/); await as(M, 'update order_settings set min_order=0');
  await as(M, 'update order_settings set preorder=false'); await no(place(A, [{ uid, size: 'M', qty: 1 }]), /not_enough_stock/); await as(M, 'update order_settings set preorder=true');
});
await ok('another shop sees neither the order nor the shop', async () => { await apply(B); const m = await mine(B); assert.equal(m.orders.length, 0); assert.equal((await as(B, 'select * from orders')).length, 0); });
await ok('manager moves the status, cannot rewrite the sum, history is kept', async () => {
  await as(M, "update orders set status='confirmed' where number=$1", [num]); await no(as(M, 'update orders set total=1'), /permission denied/);
  assert.deepEqual((await mine(A)).orders[0].events.map((e) => e[0]), ['sent', 'confirmed']);
});
await ok('tracking: manager fills it, the shop sees it, bad links are refused', async () => {
  await as(M, "update orders set status='shipped', carrier='Казпочта', track_no='KZ123', track_url='https://example.com/KZ123', eta='2027-01-05', place='Караганда' where number=$1", [num]);
  await no(as(M, "update orders set track_url='javascript:alert(1)'"), /violates check/);
  const o = (await mine(A)).orders[0]; assert.deepEqual([o.carrier, o.track, o.place, o.eta], ['Казпочта', 'KZ123', 'Караганда', '2027-01-05']); assert.equal(o.events.at(-1)[2], 'Караганда');
  assert.equal((await as(A, "update orders set track_no='x' returning id")).length, 0); assert.equal((await as(C, "update orders set track_no='x' returning id")).length, 0);
});
await ok('blocked shop loses prices and ordering', async () => {
  await as(M, "update shops set status='blocked' where user_id=$1", [A]); assert.deepEqual((await mine(A)).prices, {}); await no(place(A, [{ uid, size: 'M', qty: 1 }]), /shop_not_approved/);
  await apply(A); assert.equal((await mine(A)).shop.status, 'blocked');
});
await ok('account deletion wipes contacts, keeps orders, staff refused', async () => {
  await as(A, 'select delete_my_account()'); await as(B, 'select delete_my_account()'); await no(as(M, 'select delete_my_account()'), /staff_account/);
  const s = (await db.query('select * from shops')).rows; assert.equal(s.length, 1); assert.equal(s[0].email, null); assert.equal(s[0].user_id, null); assert.equal((await db.query('select count(*)::int c from orders')).rows[0].c, 1);
});
console.log(n + ' database checks passed'); process.exit(0);

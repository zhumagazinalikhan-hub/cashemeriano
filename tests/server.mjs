// Serves the site and pretends to be Supabase (sign-in and functions) on top of the throwaway database.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeDb } from './db.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2' };
export async function start(port = 0, { confirm = true } = {}) {
  const T = await makeDb(), pw = new Map(), confirmed = new Set();
  const jwt = (u) => ['e30', Buffer.from(JSON.stringify({ sub: u.id, exp: Date.now() / 1000 + 3600 | 0 })).toString('base64url'), 'x'].join('.');
  const session = (u) => ({ access_token: jwt(u), token_type: 'bearer', expires_in: 3600, expires_at: (Date.now() / 1000 | 0) + 3600, refresh_token: 'r', user: { id: u.id, aud: 'authenticated', email: u.email, user_metadata: u.meta, app_metadata: {}, identities: [{}], created_at: new Date().toISOString() } });
  const srv = http.createServer(async (q, r) => {
    const url = new URL(q.url, 'http://x'), send = (c, b) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(b)); };
    let body = ''; for await (const c of q) body += c;
    try {
      if (url.pathname.startsWith('/rest/v1/rpc/')) {
        const f = url.pathname.slice(13).replace(/\W/g, ''), a = body ? JSON.parse(body) : {}, k = Object.keys(a);
        const tok = (q.headers.authorization || '').split('.')[1]; let uid = null; try { uid = JSON.parse(Buffer.from(tok, 'base64url')).sub; } catch {}
        const rows = await T.as(uid, `select ${f}(${k.map((x, i) => `${x} => $${i + 1}`)}) r`, k.map((x) => typeof a[x] === 'object' ? JSON.stringify(a[x]) : a[x]));
        return send(200, rows[0].r === '' ? null : rows[0].r);
      }
      if (url.pathname === '/auth/v1/signup') {
        const a = JSON.parse(body); if (pw.has(a.email)) return send(422, { code: 'user_already_exists', msg: 'User already registered' });
        const u = await T.newUser(a.email, a.data); u.meta = a.data; pw.set(a.email, { p: a.password, u });
        if (!confirm) { confirmed.add(a.email); return send(200, session(u)); } return send(200, session(u).user);
      }
      if (url.pathname === '/auth/v1/token') {
        const a = JSON.parse(body), x = pw.get(a.email); if (!x || x.p !== a.password) return send(400, { code: 'invalid_credentials', msg: 'Invalid login credentials' });
        if (!confirmed.has(a.email)) return send(400, { code: 'email_not_confirmed', msg: 'Email not confirmed' }); return send(200, session(x.u));
      }
      if (url.pathname.startsWith('/auth/')) return send(200, {});
      let f = path.join(root, decodeURIComponent(url.pathname)); if (f.endsWith('/')) f += 'index.html';
      if (!f.startsWith(root) || !fs.existsSync(f)) return send(404, {});
      r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    } catch (e) { send(400, { code: e.code, message: e.message }); }
  });
  await new Promise((d) => srv.listen(port, d));
  return { ...T, confirmed, url: `http://localhost:${srv.address().port}`, close: () => srv.close() };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log((await start(8080, { confirm: false })).url + '/');

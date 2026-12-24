// Puts the site's own files inside the app: it opens at once and shows the collection without a connection.
import fs from 'node:fs';
const site = new URL('../', import.meta.url), www = new URL('./www/', import.meta.url);
fs.rmSync(www, { recursive: true, force: true });
for (const d of ['css', 'js', 'fonts', 'img']) fs.cpSync(new URL(d, site), new URL(d, www), { recursive: true });
fs.copyFileSync(new URL('index.html', site), new URL('index.html', www));
console.log('www ready');

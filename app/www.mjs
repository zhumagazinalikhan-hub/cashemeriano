// Puts the site's own files inside the app: it opens at once and shows the collection without a connection.
import fs from 'node:fs';
const site = new URL('../', import.meta.url), www = new URL('./www/', import.meta.url);
fs.rmSync(www, { recursive: true, force: true });
for (const d of ['css', 'js', 'fonts', 'img']) fs.cpSync(new URL(d, site), new URL(d, www), { recursive: true });
fs.copyFileSync(new URL('index.html', site), new URL('index.html', www));
// APP_DEMO=1: a test build with the demo account. No admin inside either build. It never talks to the real database.
if (process.env.APP_DEMO === '1') {
  const f = new URL('index.html', www), h = fs.readFileSync(f, 'utf8'), tag = '<script src="js/supabase.js"></script>';
  if (!h.includes(tag)) throw new Error('demo: supabase script tag not found');
  fs.writeFileSync(f, h.replace(tag, '<script>window.CM_DEMO=true</script>'));
  fs.rmSync(new URL('js/supabase.js', www));
}
console.log('www ready' + (process.env.APP_DEMO === '1' ? ', demo' : ''));

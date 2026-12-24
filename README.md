# Cashemeriano

Wholesale menswear: site, iPhone app, admin and database in one place.

- `index.html`, `css/`, `js/`, `img/`, `fonts/`: the site (cashemeriano.com). No build step. `/?demo` opens it with pretend prices and orders.
- `app/`: the iPhone app. The site's files are copied inside it. `npm ci && npm run sync && npm run open` opens Xcode.
- `admin/`: the panel (admin.cashemeriano.com).
- `supabase/`: database. Shops only reach it through five functions; prices are sent to approved shops alone.
- `tests/`: `npm ci && npm test` checks access rules and walks a shop's whole path on a phone screen.

## Going live, in this order
1. Apply `supabase/migrations/20261224100000_b2b_orders.sql`, then `supabase/scripts/texts-ru-kz.sql`.
2. Supabase, Authentication: Site URL `https://cashemeriano.com`, add `https://admin.cashemeriano.com/**` to redirect URLs, connect your own SMTP sender.
3. Merge to `main`: the site updates itself. Deploy the admin.
4. TestFlight: see `.github/workflows/testflight.yml`.

# Cashemeriano admin

The staff admin panel for cashemeriano.com: products (texts in RU / KZ / EN, sizes and stock, retail and wholesale prices, photos), the home page blocks and info pages, and the team.

- **App:** Next.js 15 (App Router) running on Cloudflare Workers through `@opennextjs/cloudflare`.
- **Data and sign-in:** Supabase project `cashemeriano` (`ikfdwilgudtpspfsctnn`, Frankfurt). Row level security lets only staff write; shoppers can read published products, retail prices and visible blocks.
- **Schema:** `../supabase/migrations`. Starting data: `../supabase/seed.sql`, generated from the site's `index.html` by `../supabase/scripts/seed-from-site.mjs`.

## Run locally

```bash
cd admin
npm install
npm run dev        # http://localhost:3000
```

The public Supabase URL and publishable key are in `.env` and `wrangler.jsonc`. No secret key is used anywhere.

## Deploy to Cloudflare

Either connect this repository in **Cloudflare → Workers & Pages → Create → Import a repository** with root directory `admin`, build command `npx opennextjs-cloudflare build` and deploy command `npx opennextjs-cloudflare deploy`, or from a computer:

```bash
cd admin && npx wrangler login && npm run deploy
```

Then add the custom domain `admin.cashemeriano.com` to the `cashemeriano-admin` Worker (Settings → Domains & Routes).

## First sign-in

1. In Supabase → Authentication → URL Configuration set **Site URL** to `https://admin.cashemeriano.com`.
2. Open the admin, choose «У меня ещё нет аккаунта», register and confirm the e-mail.
3. The first owner is added once by SQL (Supabase → SQL editor):
   ```sql
   insert into public.staff (user_id, email, role, name)
   select id, email, 'owner', 'Алихан' from auth.users where email = 'YOUR_EMAIL';
   ```
4. After that the owner adds colleagues in «Команда».

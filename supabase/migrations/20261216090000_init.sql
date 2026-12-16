-- Cashemeriano: catalogue, site content and staff access for the admin panel.
-- Translatable text is stored as jsonb {"ru": "...", "kz": "...", "en": "..."}.

create extension if not exists pgcrypto;

-- Staff ---------------------------------------------------------------
create table public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  role text not null default 'manager' check (role in ('owner','manager','content')),
  created_at timestamptz not null default now()
);

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()));
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and role = 'owner');
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

-- Catalogue -----------------------------------------------------------
create table public.categories (
  id text primary key,
  name jsonb not null default '{}'::jsonb,
  sort int not null default 0
);

create table public.price_tiers (
  code text primary key,
  name text not null,
  discount_pct numeric(5,2) not null default 0,
  sort int not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  sku text unique,
  category_id text references public.categories(id) on update cascade on delete set null,
  name jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  color jsonb not null default '{}'::jsonb,
  color_hex text,
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  stock int not null default 0 check (stock >= 0),
  sort int not null default 0,
  unique (product_id, size)
);
create index product_variants_product_idx on public.product_variants(product_id);

create table public.product_prices (
  product_id uuid not null references public.products(id) on delete cascade,
  tier_code text not null references public.price_tiers(code) on update cascade,
  price numeric(12,2) not null check (price >= 0),
  primary key (product_id, tier_code)
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt jsonb not null default '{}'::jsonb,
  sort int not null default 0
);
create index product_images_product_idx on public.product_images(product_id);

-- Site content --------------------------------------------------------
create table public.content_blocks (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('splash','hero','new_arrivals','lookbook','b2b','promo','text')),
  title jsonb not null default '{}'::jsonb,
  subtitle jsonb not null default '{}'::jsonb,
  cta_text jsonb not null default '{}'::jsonb,
  cta_link text,
  image_url text,
  audience text not null default 'all' check (audience in ('all','retail','b2b')),
  starts_at date,
  ends_at date,
  visible boolean not null default true,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
create trigger content_blocks_touch before update on public.content_blocks for each row execute function public.touch_updated_at();

create table public.pages (
  slug text primary key,
  title jsonb not null default '{}'::jsonb,
  body jsonb not null default '{}'::jsonb,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);
create trigger pages_touch before update on public.pages for each row execute function public.touch_updated_at();

create table public.audit_log (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid(),
  action text not null,
  entity text not null,
  entity_id text,
  created_at timestamptz not null default now()
);

-- Row level security ---------------------------------------------------
alter table public.staff enable row level security;
alter table public.categories enable row level security;
alter table public.price_tiers enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_prices enable row level security;
alter table public.product_images enable row level security;
alter table public.content_blocks enable row level security;
alter table public.pages enable row level security;
alter table public.audit_log enable row level security;

create policy "staff read staff" on public.staff for select to authenticated using (public.is_staff());
create policy "owner manages staff" on public.staff for all to authenticated using (public.is_owner()) with check (public.is_owner());

create policy "public read categories" on public.categories for select using (true);
create policy "staff write categories" on public.categories for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "staff read tiers" on public.price_tiers for select to authenticated using (public.is_staff());
create policy "owner write tiers" on public.price_tiers for all to authenticated using (public.is_owner()) with check (public.is_owner());

create policy "public read published products" on public.products for select using (status = 'published' or public.is_staff());
create policy "staff write products" on public.products for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "public read variants" on public.product_variants for select using (
  public.is_staff() or exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy "staff write variants" on public.product_variants for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Retail prices are public; wholesale prices are visible to staff only (verified partners come with the B2B phase).
create policy "public read retail prices" on public.product_prices for select using (
  public.is_staff() or (tier_code = 'retail' and exists (select 1 from public.products p where p.id = product_id and p.status = 'published')));
create policy "staff write prices" on public.product_prices for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "public read images" on public.product_images for select using (
  public.is_staff() or exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy "staff write images" on public.product_images for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "public read visible blocks" on public.content_blocks for select using (
  public.is_staff() or (visible and audience in ('all','retail')
    and (starts_at is null or starts_at <= current_date) and (ends_at is null or ends_at >= current_date)));
create policy "staff write blocks" on public.content_blocks for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "public read pages" on public.pages for select using (published or public.is_staff());
create policy "staff write pages" on public.pages for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "staff read audit" on public.audit_log for select to authenticated using (public.is_staff());
create policy "staff write audit" on public.audit_log for insert to authenticated with check (public.is_staff());

-- Media bucket: public read, staff upload -------------------------------
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
create policy "staff upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_staff());
create policy "staff update media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_staff());
create policy "staff delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_staff());

-- Reference data --------------------------------------------------------
insert into public.price_tiers (code, name, discount_pct, sort) values
  ('retail', 'Розница', 0, 0),
  ('partner', 'Partner', 40, 1),
  ('key_partner', 'Key Partner', 45, 2);

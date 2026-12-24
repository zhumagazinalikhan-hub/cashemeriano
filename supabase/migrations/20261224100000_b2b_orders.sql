-- Wholesale: shops, private trade prices, orders and ordering rules.
-- The site and the app talk to five functions only: site_catalogue, my_shop, apply_shop, place_order, delete_my_account.

-- Who may work with shops and orders (content managers may not) -----------
create or replace function private.is_sales() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and role in ('owner','manager'));
$$;

-- Ordering rules: one row -------------------------------------------------
create table public.order_settings (
  id boolean primary key default true check (id),
  min_order numeric(12,2) not null default 0 check (min_order >= 0),
  packs jsonb not null default '{"shirts":{"S":1,"M":3,"L":4,"XL":3,"XXL":1},"knitwear":{"S":1,"M":3,"L":4,"XL":3,"XXL":1},"jackets":{"S":1,"M":2,"L":3,"XL":2,"XXL":1},"trousers":{"S":1,"M":3,"L":4,"XL":3,"XXL":1}}'::jsonb,
  -- cm: body girths a size fits up to, and the garment's sleeve (arm), length (len), inseam. Sample until the owner enters the real one.
  size_chart jsonb not null default '{"shirts":{"S":{"chest":96,"waist":82,"hips":97,"arm":62,"len":68},"M":{"chest":102,"waist":88,"hips":102,"arm":63,"len":70},"L":{"chest":108,"waist":94,"hips":107,"arm":65,"len":72},"XL":{"chest":114,"waist":101,"hips":113,"arm":66,"len":74},"XXL":{"chest":120,"waist":108,"hips":119,"arm":68,"len":76}},"knitwear":{"S":{"chest":96,"waist":82,"hips":97,"arm":62,"len":68},"M":{"chest":102,"waist":88,"hips":102,"arm":63,"len":70},"L":{"chest":108,"waist":94,"hips":107,"arm":65,"len":72},"XL":{"chest":114,"waist":101,"hips":113,"arm":66,"len":74},"XXL":{"chest":120,"waist":108,"hips":119,"arm":68,"len":76}},"jackets":{"S":{"chest":96,"waist":82,"hips":97,"arm":62,"len":68},"M":{"chest":102,"waist":88,"hips":102,"arm":63,"len":70},"L":{"chest":108,"waist":94,"hips":107,"arm":65,"len":72},"XL":{"chest":114,"waist":101,"hips":113,"arm":66,"len":74},"XXL":{"chest":120,"waist":108,"hips":119,"arm":68,"len":76}},"trousers":{"S":{"waist":82,"hips":97,"thigh":56,"inseam":78},"M":{"waist":88,"hips":102,"thigh":59,"inseam":80},"L":{"waist":94,"hips":107,"thigh":62,"inseam":81},"XL":{"waist":101,"hips":113,"thigh":66,"inseam":82},"XXL":{"waist":108,"hips":119,"thigh":70,"inseam":83}}}'::jsonb,
  preorder boolean not null default true,        -- true: sizes without stock can be ordered
  whatsapp text,                                 -- digits only, shown to shops
  updated_at timestamptz not null default now()
);
insert into public.order_settings default values;
create trigger order_settings_touch before update on public.order_settings for each row execute function public.touch_updated_at();

-- Shops ---------------------------------------------------------------------
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  email text,
  name text not null check (char_length(name) between 2 and 120),
  bin text not null check (bin ~ '^\d{12}$'),
  city text not null check (char_length(city) between 2 and 80),
  contact text not null default '' check (char_length(contact) <= 120),
  phone text not null check (char_length(phone) between 6 and 30),
  status text not null default 'pending' check (status in ('pending','approved','rejected','blocked')),
  tier_code text references public.price_tiers(code) on update cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'approved' or tier_code is not null)
);
create index shops_status_idx on public.shops(status);
create index shops_tier_idx on public.shops(tier_code);
create trigger shops_touch before update on public.shops for each row execute function public.touch_updated_at();

create or replace function private.my_tier() returns text
language sql stable security definer set search_path = '' as $$
  select tier_code from public.shops where user_id = (select auth.uid()) and status = 'approved';
$$;

-- Orders ----------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  shop_id uuid not null references public.shops(id) on delete restrict,
  client_key uuid not null,                      -- made on the phone: the same order sent twice is saved once
  status text not null default 'sent' check (status in ('sent','confirmed','invoiced','shipped','delivered','cancelled')),
  tier_code text not null,
  pieces int not null check (pieces > 0),
  total numeric(14,2) not null check (total >= 0),
  comment text not null default '' check (char_length(comment) <= 1000),
  carrier text not null default '' check (char_length(carrier) <= 80),       -- delivery: who carries it
  track_no text not null default '' check (char_length(track_no) <= 80),
  track_url text not null default '' check (track_url = '' or track_url ~ '^https://[^\s"<>]+$'),
  eta date,
  place text not null default '' check (char_length(place) <= 160),          -- where it is now, in the manager's words
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, client_key)
);
create index orders_created_idx on public.orders(created_at desc);
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  legacy_id text, sku text, name jsonb not null, color jsonb not null default '{}'::jsonb,  -- as sold
  size text not null,
  qty int not null check (qty between 1 and 999),
  price numeric(12,2) not null check (price >= 0)
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_product_idx on public.order_items(product_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text not null default '',
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events(order_id);

create or replace function private.log_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status or (new.place is distinct from old.place and new.place <> '') then
    insert into public.order_events (order_id, status, note) values (new.id, new.status, case when tg_op = 'UPDATE' and new.place is distinct from old.place then new.place else '' end);
  end if;
  return new;
end; $$;
create trigger orders_log after insert or update on public.orders for each row execute function private.log_order_status();

-- Access: shops only ever go through the functions below; tables are for staff ---
alter table public.order_settings enable row level security;
alter table public.shops enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;

create policy "staff read settings" on public.order_settings for select to authenticated using (private.is_staff());
create policy "sales write settings" on public.order_settings for update to authenticated using (private.is_sales()) with check (private.is_sales());
create policy "sales read shops" on public.shops for select to authenticated using (private.is_sales());
create policy "sales update shops" on public.shops for update to authenticated using (private.is_sales()) with check (private.is_sales());
create policy "sales read orders" on public.orders for select to authenticated using (private.is_sales());
create policy "sales update orders" on public.orders for update to authenticated using (private.is_sales()) with check (private.is_sales());
create policy "sales read items" on public.order_items for select to authenticated using (private.is_sales());
create policy "sales read events" on public.order_events for select to authenticated using (private.is_sales());

-- Staff may change the status of an order, never its sums or lines.
revoke all on public.order_settings, public.shops, public.orders, public.order_items, public.order_events from anon, authenticated;
grant select on public.order_settings, public.shops, public.orders, public.order_items, public.order_events to authenticated;
grant update (min_order, packs, size_chart, preorder, whatsapp) on public.order_settings to authenticated;
grant update (status, tier_code) on public.shops to authenticated;
grant update (status, carrier, track_no, track_url, eta, place) on public.orders to authenticated;

-- Wholesale only: no price is public any more.
drop policy "public read retail prices" on public.product_prices;
create policy "staff read prices" on public.product_prices for select to authenticated using (private.is_staff());

-- What everyone sees: the collection without prices ---------------------------
create or replace function public.site_catalogue() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'rules', (select jsonb_build_object('min', min_order, 'packs', packs, 'chart', size_chart, 'preorder', preorder, 'whatsapp', whatsapp) from public.order_settings),
    'products', coalesce((select jsonb_agg(jsonb_build_object(
      'uid', p.id, 'id', p.legacy_id, 'sku', p.sku, 'cat', p.category_id, 'name', p.name, 'desc', p.description, 'color', p.color, 'hex', p.color_hex,
      'pics', coalesce((select jsonb_agg(i.url order by i.sort) from public.product_images i where i.product_id = p.id), '[]'::jsonb),
      'sizes', coalesce((select jsonb_agg(jsonb_build_array(v.size, v.stock > 0) order by v.sort) from public.product_variants v where v.product_id = p.id), '[]'::jsonb)
    ) order by p.sort) from public.products p where p.status = 'published'), '[]'::jsonb));
$$;

-- What a signed-in shop sees: its own status, prices and orders ----------------
create or replace function public.my_shop() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'shop', (select jsonb_build_object('name', s.name, 'bin', s.bin, 'city', s.city, 'contact', s.contact, 'phone', s.phone, 'status', s.status)
             from public.shops s where s.user_id = (select auth.uid())),
    'prices', coalesce((select jsonb_object_agg(t.product_id, jsonb_build_array(t.price, r.price))
             from public.product_prices t join public.products p on p.id = t.product_id and p.status = 'published'
             left join public.product_prices r on r.product_id = t.product_id and r.tier_code = 'retail'
             where t.tier_code = private.my_tier()), '{}'::jsonb),
    'orders', coalesce((select jsonb_agg(o.x order by o.created_at desc) from (
        select o.created_at, jsonb_build_object('number', o.number, 'status', o.status, 'pieces', o.pieces, 'total', o.total, 'comment', o.comment, 'at', o.created_at,
          'carrier', o.carrier, 'track', o.track_no, 'url', o.track_url, 'eta', o.eta, 'place', o.place,
          'events', (select jsonb_agg(jsonb_build_array(e.status, e.created_at, e.note) order by e.id) from public.order_events e where e.order_id = o.id),
          'items', (select jsonb_agg(jsonb_build_object('uid', i.product_id, 'id', i.legacy_id, 'name', i.name, 'color', i.color, 'size', i.size, 'qty', i.qty, 'price', i.price, 'sku', i.sku) order by i.id)
                    from public.order_items i where i.order_id = o.id)) x
        from public.orders o join public.shops s on s.id = o.shop_id where s.user_id = (select auth.uid()) order by o.created_at desc limit 100) o), '[]'::jsonb));
$$;

-- Application for a trade account -----------------------------------------------
create or replace function public.apply_shop(p_name text, p_bin text, p_city text, p_contact text, p_phone text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  insert into public.shops (user_id, email, name, bin, city, contact, phone)
  values (uid, (select email from auth.users where id = uid), trim(p_name), regexp_replace(p_bin, '\D', '', 'g'), trim(p_city), trim(coalesce(p_contact, '')), trim(p_phone))
  on conflict (user_id) do update
    set name = excluded.name, bin = excluded.bin, city = excluded.city, contact = excluded.contact, phone = excluded.phone, status = 'pending', tier_code = null
    where public.shops.status in ('pending', 'rejected');
  return public.my_shop();
end; $$;

-- Order: prices, minimum and stock are checked here, never on the phone -----------
-- p_items: [{"uid": product id, "size": "M", "qty": 3}, ...]
create or replace function public.place_order(p_key uuid, p_items jsonb, p_comment text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.shops; r public.order_settings; o public.orders; n int; asked int; sum_total numeric; sum_qty int;
begin
  select * into s from public.shops where user_id = (select auth.uid()) and status = 'approved' for update;
  if s.id is null then raise exception 'shop_not_approved'; end if;
  select * into o from public.orders where shop_id = s.id and client_key = p_key;
  if o.id is not null then return jsonb_build_object('number', o.number); end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 1000 then raise exception 'empty_order'; end if;
  select * into r from public.order_settings;

  create temp table if not exists _lines (product_id uuid, size text, qty int, price numeric, stock int) on commit drop;
  truncate pg_temp._lines;
  insert into pg_temp._lines
    select a.uid, a.size, a.qty, t.price, v.stock
    from (select (x->>'uid')::uuid uid, x->>'size' size, sum((x->>'qty')::int)::int qty from jsonb_array_elements(p_items) x group by 1, 2) a
    join public.products p on p.id = a.uid and p.status = 'published'
    join public.product_variants v on v.product_id = p.id and v.size = a.size
    join public.product_prices t on t.product_id = p.id and t.tier_code = s.tier_code;
  select count(*), sum(qty * price), sum(qty) into n, sum_total, sum_qty from pg_temp._lines;
  select count(distinct (x->>'uid', x->>'size')) into asked from jsonb_array_elements(p_items) x;
  if n = 0 or n <> asked then raise exception 'item_unavailable'; end if;
  if exists (select 1 from pg_temp._lines where qty not between 1 and 999) then raise exception 'bad_quantity'; end if;
  if not r.preorder and exists (select 1 from pg_temp._lines where qty > stock) then raise exception 'not_enough_stock'; end if;
  if sum_total < r.min_order then raise exception 'below_minimum'; end if;

  insert into public.orders (shop_id, client_key, tier_code, pieces, total, comment)
  values (s.id, p_key, s.tier_code, sum_qty, sum_total, left(trim(coalesce(p_comment, '')), 1000)) returning * into o;
  insert into public.order_items (order_id, product_id, legacy_id, sku, name, color, size, qty, price)
    select o.id, p.id, p.legacy_id, p.sku, p.name, p.color, l.size, l.qty, l.price
    from pg_temp._lines l join public.products p on p.id = l.product_id
    join public.product_variants v on v.product_id = p.id and v.size = l.size order by p.sort, v.sort;
  return jsonb_build_object('number', o.number);
end; $$;

-- Apple requires that an account made in the app can be deleted in the app.
-- Orders stay for accounting; the shop's contact details are wiped.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if exists (select 1 from public.staff where user_id = uid) then raise exception 'staff_account'; end if;
  delete from public.shops s where s.user_id = uid and not exists (select 1 from public.orders o where o.shop_id = s.id);
  update public.shops set status = 'blocked', email = null, contact = '', phone = 'удалено' where user_id = uid;
  delete from auth.users where id = uid;
end; $$;

revoke execute on function public.site_catalogue(), public.my_shop(), public.apply_shop(text,text,text,text,text), public.place_order(uuid,jsonb,text), public.delete_my_account() from public, anon, authenticated;
grant execute on function public.site_catalogue() to anon, authenticated;
grant execute on function public.my_shop(), public.apply_shop(text,text,text,text,text), public.place_order(uuid,jsonb,text), public.delete_my_account() to authenticated;

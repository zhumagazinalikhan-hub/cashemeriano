import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/auth';

export default async function Dashboard() {
  const me = await requireStaff();
  const supabase = await createClient();
  const [all, published, drafts, variants, blocks, newOrders, newShops] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('status', 'draft'),
    supabase.from('product_variants').select('stock'),
    supabase.from('content_blocks').select('id', { count: 'exact', head: true }).eq('visible', true),
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'sent'),
    supabase.from('shops').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);
  const stock = (variants.data ?? []).reduce((s, v) => s + (v.stock ?? 0), 0);
  const today = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Almaty' }).format(new Date());
  const first = (me.name || me.email).split(/[ @]/)[0];
  return (
    <>
      <header className="head">
        <div><p className="eyebrow">{today}</p><h1>Здравствуйте, {first}</h1></div>
        <Link href="/products/new" className="btn primary">+ Добавить товар</Link>
      </header>
      <section className="kpis" aria-label="Сводка">
        <Link href="/orders?status=sent" className="card kpi" style={{ textDecoration: 'none', color: 'inherit' }}><span>Новые заказы</span><b>{newOrders.count ?? 0}</b><span>ждут подтверждения</span></Link>
        <Link href="/shops" className="card kpi" style={{ textDecoration: 'none', color: 'inherit' }}><span>Заявки магазинов</span><b>{newShops.count ?? 0}</b><span>ждут проверки</span></Link>
        <div className="card kpi"><span>Товаров в каталоге</span><b>{all.count ?? 0}</b><span>опубликовано {published.count ?? 0}</span></div>
        <div className="card kpi"><span>Черновики</span><b>{drafts.count ?? 0}</b><span>не видны покупателям</span></div>
        <div className="card kpi"><span>Остаток на складе</span><b>{stock}</b><span>штук по всем размерам</span></div>
        <div className="card kpi"><span>Блоков на главной</span><b>{blocks.count ?? 0}</b><span>видны покупателям</span></div>
      </section>
      <section className="card stack">
        <h2>С чего начать</h2>
        <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
          <li>Заполните названия и описания товаров на русском и казахском в разделе <Link href="/products">Товары</Link>.</li>
          <li>Задайте минимальный заказ и стандартные наборы в разделе <Link href="/rules">Правила заказа</Link>.</li>
          <li>Укажите остатки по размерам и проверьте розничные и оптовые цены.</li>
          <li>Обновите баннер и тексты главной в разделе <Link href="/content">Контент сайта</Link>.</li>
        </ol>
        <p className="muted">Раздел поддержки появится позже.</p>
      </section>
    </>
  );
}

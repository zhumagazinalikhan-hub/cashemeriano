import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { imageUrl, money, t, type I18n } from '@/lib/i18n';

const STATUS: Record<string, [string, string]> = { published: ['Опубликован', 'ok'], draft: ['Черновик', ''], hidden: ['Скрыт', 'wait'] };

type Row = {
  id: string; sku: string | null; name: I18n; status: string; category_id: string | null;
  product_images: { url: string; sort: number }[]; product_variants: { stock: number }[]; product_prices: { tier_code: string; price: number }[];
};

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; status?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: cats }, { data }] = await Promise.all([
    supabase.from('categories').select('id, name').order('sort'),
    (() => {
      let q = supabase.from('products').select('id, sku, name, status, category_id, product_images(url, sort), product_variants(stock), product_prices(tier_code, price)').order('sort');
      if (sp.cat) q = q.eq('category_id', sp.cat);
      if (sp.status) q = q.eq('status', sp.status);
      return q;
    })(),
  ]);
  const needle = (sp.q ?? '').trim().toLowerCase();
  const rows = ((data ?? []) as Row[]).filter((p) => !needle || JSON.stringify(p.name).toLowerCase().includes(needle) || (p.sku ?? '').toLowerCase().includes(needle));
  const catName = new Map((cats ?? []).map((c) => [c.id, t(c.name)]));

  return (
    <>
      <header className="head">
        <div><p className="eyebrow">Каталог</p><h1>Товары</h1></div>
        <Link href="/products/new" className="btn primary">+ Добавить товар</Link>
      </header>
      <form className="filters" role="search">
        <label><span className="sr">Поиск</span><input className="input" name="q" defaultValue={sp.q} placeholder="Название или артикул" style={{ minWidth: 260 }} /></label>
        <select className="input" name="cat" defaultValue={sp.cat ?? ''} aria-label="Категория">
          <option value="">Все категории</option>
          {(cats ?? []).map((c) => <option key={c.id} value={c.id}>{t(c.name)}</option>)}
        </select>
        <select className="input" name="status" defaultValue={sp.status ?? ''} aria-label="Статус">
          <option value="">Любой статус</option><option value="published">Опубликован</option><option value="draft">Черновик</option><option value="hidden">Скрыт</option>
        </select>
        <button className="btn">Показать</button>
        <span className="muted">{rows.length} шт.</span>
      </form>
      <section className="card" style={{ padding: 8 }}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th scope="col" style={{ width: '42%' }}>Товар</th><th scope="col" style={{ width: '16%' }}>Категория</th><th scope="col" className="num" style={{ width: '9%' }}>Остаток</th><th scope="col" className="num" style={{ width: '11%' }}>Розница</th><th scope="col" className="num" style={{ width: '11%' }}>Partner</th><th scope="col" style={{ width: '11%' }}>Статус</th></tr></thead>
            <tbody>
              {rows.map((p) => {
                const img = [...p.product_images].sort((a, b) => a.sort - b.sort)[0];
                const price = (code: string) => p.product_prices.find((x) => x.tier_code === code)?.price;
                const stock = p.product_variants.reduce((s, v) => s + v.stock, 0);
                const [label, cls] = STATUS[p.status] ?? [p.status, ''];
                return (
                  <tr key={p.id}>
                    <td><Link className="prod" href={`/products/${p.id}`}>{img ? <img src={imageUrl(img.url)} alt="" /> : <span className="ph" />}<span><b style={{ fontWeight: 500 }}>{t(p.name) || 'Без названия'}</b><small>{p.sku ?? 'без артикула'}{!p.name?.ru && ' · нет текста на русском'}</small></span></Link></td>
                    <td>{catName.get(p.category_id ?? '') ?? '—'}</td>
                    <td className="num" style={stock === 0 ? { color: '#8A2E1C' } : undefined}>{stock}</td>
                    <td className="num">{money(price('retail'))}</td>
                    <td className="num">{money(price('partner'))}</td>
                    <td><span className={`chip ${cls}`}>{label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { t } from '@/lib/i18n';
import LangFields from '@/components/LangFields';
import ImagesEditor from '@/components/ImagesEditor';
import SubmitButton from '@/components/SubmitButton';
import ConfirmButton from '@/components/ConfirmButton';
import { deleteProduct, removeSize, saveProduct } from '../actions';

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: p }, { data: cats }, { data: tiers }] = await Promise.all([
    supabase.from('products').select('*, product_images(id, url, sort), product_variants(size, stock, sort), product_prices(tier_code, price)').eq('id', id).maybeSingle(),
    supabase.from('categories').select('id, name').order('sort'),
    supabase.from('price_tiers').select('code, name, discount_pct').order('sort'),
  ]);
  if (!p) notFound();
  const variants = [...p.product_variants].sort((a: { sort: number }, b: { sort: number }) => a.sort - b.sort);
  const price = (code: string) => p.product_prices.find((x: { tier_code: string }) => x.tier_code === code)?.price ?? '';
  const save = saveProduct.bind(null, id);
  const del = deleteProduct.bind(null, id);

  return (
    <>
      <header className="head">
        <div><p className="eyebrow"><Link href="/products">Товары</Link> · {p.sku ?? 'без артикула'}</p><h1>{t(p.name) || 'Новый товар'}</h1></div>
      </header>
      {sp.saved && <p className="flash" role="status">Сохранено.</p>}
      {sp.error && <p className="flash err" role="alert">Не сохранилось: {sp.error}</p>}
      <div className="row">
        <form id="product-meta" action={save} className="grow stack">
          <section className="card stack">
            <h2>Описание</h2>
            <LangFields fields={[
              { name: 'name', label: 'Название', value: p.name },
              { name: 'color', label: 'Цвет', value: p.color },
              { name: 'description', label: 'Описание', value: p.description, multiline: true },
            ]} />
          </section>
          <section className="card stack">
            <h2>Остатки по размерам</h2>
            <div className="stockgrid">
              {variants.map((v: { size: string; stock: number }) => (
                <label key={v.size}>{v.size}<input className="input" type="number" min={0} name={`stock.${v.size}`} defaultValue={v.stock} /></label>
              ))}
              <label>Новый размер<input className="input" name="new_size" placeholder="напр. 46" /></label>
            </div>
          </section>
          <section className="card stack">
            <h2>Цены</h2>
            <div className="grid3">
              {(tiers ?? []).map((tier) => (
                <label key={tier.code} className="f">
                  {tier.name}{tier.discount_pct > 0 ? ` (−${tier.discount_pct}% от розницы)` : ''}, ₸
                  <input className="input" inputMode="numeric" name={`price.${tier.code}`} defaultValue={price(tier.code)} />
                </label>
              ))}
            </div>
            <p className="muted">Оптовые цены видят только сотрудники и, позже, проверенные партнёры.</p>
          </section>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <SubmitButton>Сохранить</SubmitButton>
            <Link href="/products" className="btn">К списку</Link>
          </div>
        </form>
        <div className="aside stack">
          <section className="card stack">
            <h2>Фото</h2>
            <ImagesEditor productId={id} images={p.product_images} siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? ''} />
          </section>
          <section className="card accent stack">
            <h2>Публикация</h2>
            <label className="f">Статус
              <select className="input" name="status" form="product-meta" defaultValue={p.status}>
                <option value="published">Опубликован: виден на сайте</option>
                <option value="draft">Черновик</option>
                <option value="hidden">Скрыт</option>
              </select>
            </label>
            <label className="f">Категория
              <select className="input" name="category_id" form="product-meta" defaultValue={p.category_id ?? ''}>
                <option value="">Без категории</option>
                {(cats ?? []).map((c) => <option key={c.id} value={c.id}>{t(c.name)}</option>)}
              </select>
            </label>
            <div className="grid2">
              <label className="f">Артикул<input className="input" name="sku" form="product-meta" defaultValue={p.sku ?? ''} /></label>
              <label className="f">Цвет точки<input className="input" type="color" name="color_hex" form="product-meta" defaultValue={p.color_hex ?? '#8C4D3B'} style={{ padding: 4 }} /></label>
            </div>
          </section>
          {variants.length > 0 && (
            <section className="card stack">
              <h3>Убрать размер</h3>
              <div className="pills">
                {variants.map((v: { size: string }) => (
                  <form key={v.size} action={removeSize.bind(null, id, v.size)}><button className="btn small">{v.size} ×</button></form>
                ))}
              </div>
            </section>
          )}
          <form action={del}><ConfirmButton message="Удалить товар насовсем? Это нельзя отменить.">Удалить товар</ConfirmButton></form>
        </div>
      </div>
    </>
  );
}

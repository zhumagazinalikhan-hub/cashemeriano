import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { t } from '@/lib/i18n';
import SubmitButton from '@/components/SubmitButton';
import { createProduct } from '../actions';

export default async function NewProduct({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: cats } = await supabase.from('categories').select('id, name').order('sort');
  return (
    <>
      <header className="head"><div><p className="eyebrow"><Link href="/products">Товары</Link></p><h1>Новый товар</h1></div></header>
      {sp.error && <p className="flash err" role="alert">Не создался: {sp.error}</p>}
      <form action={createProduct} className="card stack" style={{ maxWidth: 560 }}>
        <label className="f">Название на русском<input className="input" name="name.ru" required /></label>
        <label className="f">Артикул<input className="input" name="sku" /></label>
        <label className="f">Категория
          <select className="input" name="category_id" defaultValue="">
            <option value="">Без категории</option>
            {(cats ?? []).map((c) => <option key={c.id} value={c.id}>{t(c.name)}</option>)}
          </select>
        </label>
        <p className="muted">Товар создастся черновиком с размерами S–XXL. Фото, цены и переводы добавите на следующем шаге.</p>
        <SubmitButton>Создать и продолжить</SubmitButton>
      </form>
    </>
  );
}

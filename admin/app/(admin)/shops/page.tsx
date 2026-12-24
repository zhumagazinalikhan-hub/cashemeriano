import { createClient } from '@/lib/supabase/server';
import { SHOP_STATUS, waLink, when, type Shop } from '@/lib/orders';
import { decideShop } from './actions';

const ORDER = ['pending', 'approved', 'rejected', 'blocked'];

export default async function Shops({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data }, { data: tiers }] = await Promise.all([
    supabase.from('shops').select('*').order('created_at', { ascending: false }),
    supabase.from('price_tiers').select('code, name, discount_pct').neq('code', 'retail').order('sort'),
  ]);
  const shops = ((data ?? []) as Shop[]).sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  return (
    <>
      <header className="head"><div><p className="eyebrow">Опт</p><h1>Магазины</h1></div></header>
      {sp.saved && <p className="flash" role="status">Сохранено. Магазин увидит изменение при следующем открытии сайта или приложения.</p>}
      {sp.error && <p className="flash err" role="alert">{sp.error}</p>}
      {shops.length === 0 && <section className="card"><p className="muted" style={{ margin: 0 }}>Заявок пока нет. Магазины подают их на сайте, кнопка «Стать партнёром».</p></section>}
      {shops.map((s) => (
        <section key={s.id} className={`card ${s.status === 'pending' ? 'accent' : ''}`}>
          <div className="row" style={{ alignItems: 'center' }}>
            <div className="grow" style={{ flexBasis: 260 }}>
              <h3>{s.name} <span className={`chip ${SHOP_STATUS[s.status][1]}`} style={{ fontFamily: 'var(--sans)', verticalAlign: 'middle' }}>{SHOP_STATUS[s.status][0]}</span></h3>
              <p style={{ margin: '6px 0 0' }}>{s.city} · БИН/ИИН {s.bin}{s.contact && ` · ${s.contact}`}</p>
              <p style={{ margin: '2px 0 0' }}><a href={waLink(s.phone)} target="_blank" rel="noopener">{s.phone}</a>{s.email && <> · <a href={`mailto:${s.email}`}>{s.email}</a></>}</p>
              <p className="muted" style={{ margin: '2px 0 0' }}>Заявка {when(s.created_at)}</p>
            </div>
            <form action={decideShop.bind(null, s.id)} className="filters">
              <select className="input" name="tier" defaultValue={s.tier_code ?? ''} aria-label={`Уровень цен, ${s.name}`}>
                <option value="">Уровень цен…</option>
                {(tiers ?? []).map((x) => <option key={x.code} value={x.code}>{x.name}, −{Number(x.discount_pct)}%</option>)}
              </select>
              <button className="btn primary" name="status" value="approved">{s.status === 'approved' ? 'Сохранить уровень' : 'Одобрить'}</button>
              {s.status === 'pending' && <button className="btn danger" name="status" value="rejected">Отклонить</button>}
              {s.status === 'approved' && <button className="btn danger" name="status" value="blocked">Закрыть доступ</button>}
            </form>
          </div>
        </section>
      ))}
    </>
  );
}

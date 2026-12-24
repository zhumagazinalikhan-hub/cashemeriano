import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { money, t } from '@/lib/i18n';
import { FLOW, NEXT_LABEL, ORDER_STATUS, waLink, when, type Item, type Shop } from '@/lib/orders';
import SubmitButton from '@/components/SubmitButton';
import ConfirmButton from '@/components/ConfirmButton';
import { saveDelivery, setOrderStatus } from '../actions';

export default async function Order({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: o } = await supabase.from('orders').select('*, shops(*), order_items(*), order_events(status, note, created_at)').eq('id', id).maybeSingle();
  if (!o) notFound();
  const shop = o.shops as Shop;
  const items = (o.order_items as Item[]).sort((a, b) => a.id - b.id);
  const groups = [...items.reduce((m, i) => {
    const k = i.product_id ?? i.sku ?? t(i.name);
    m.set(k, [...(m.get(k) ?? []), i]);
    return m;
  }, new Map<string, Item[]>()).values()];
  const next = FLOW[FLOW.indexOf(o.status) + 1];
  const open = o.status !== 'cancelled' && o.status !== 'delivered';
  return (
    <>
      <header className="head">
        <div><p className="eyebrow"><Link href="/orders">Заказы</Link></p><h1>CM-{o.number}</h1></div>
        <span className={`chip ${ORDER_STATUS[o.status][1]}`}>{ORDER_STATUS[o.status][0]}</span>
      </header>
      {sp.saved && <p className="flash" role="status">{sp.saved === 'delivery' ? 'Доставка сохранена' : 'Статус сохранён'}, магазин это уже видит.</p>}
      {sp.error && <p className="flash err" role="alert">{sp.error}</p>}
      <div className="row">
        <section className="grow card" style={{ padding: 8 }}>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th scope="col">Товар</th><th scope="col">Размеры</th><th scope="col" className="num">Штук</th><th scope="col" className="num">Цена</th><th scope="col" className="num">Сумма</th></tr></thead>
              <tbody>
                {groups.map((g) => {
                  const n = g.reduce((s, i) => s + i.qty, 0);
                  return (
                    <tr key={g[0].id}>
                      <td>{t(g[0].name)}<br /><span className="muted">{t(g[0].color)} · {g[0].sku ?? 'без артикула'}</span></td>
                      <td>{g.map((i) => `${i.size} × ${i.qty}`).join(', ')}</td>
                      <td className="num">{n}</td>
                      <td className="num">{money(g[0].price)}</td>
                      <td className="num">{money(n * g[0].price)}</td>
                    </tr>
                  );
                })}
                <tr><td colSpan={2}><b>Итого</b></td><td className="num"><b>{o.pieces}</b></td><td /><td className="num"><b>{money(o.total)}</b></td></tr>
              </tbody>
            </table>
          </div>
        </section>
        <aside className="aside stack">
          {open && (
            <div className="card accent stack">
              {next && <form action={setOrderStatus.bind(null, id, o.status, next)}><SubmitButton>{NEXT_LABEL[o.status]}</SubmitButton></form>}
              <form action={setOrderStatus.bind(null, id, o.status, 'cancelled')}><ConfirmButton message={`Отменить заказ CM-${o.number}?`}>Отменить заказ</ConfirmButton></form>
            </div>
          )}
          {o.status !== 'cancelled' && (
            <form action={saveDelivery.bind(null, id)} className="card stack">
              <h2>Доставка</h2>
              <label className="f">Служба доставки<input className="input" name="carrier" defaultValue={o.carrier} maxLength={80} /></label>
              <label className="f">Трек-номер<input className="input" name="track_no" defaultValue={o.track_no} maxLength={80} /></label>
              <label className="f">Ссылка для отслеживания<input className="input" name="track_url" type="url" defaultValue={o.track_url} placeholder="https://" /></label>
              <label className="f">Где сейчас<input className="input" name="place" defaultValue={o.place} maxLength={160} placeholder="Например: Караганда, сортировка" /></label>
              <label className="f">Ожидаемая дата<input className="input" name="eta" type="date" defaultValue={o.eta ?? ''} /></label>
              <SubmitButton className="btn">Сохранить доставку</SubmitButton>
            </form>
          )}
          <div className="card stack">
            <h2>{shop.name}</h2>
            <p style={{ margin: 0 }}>{shop.city}<br />БИН/ИИН {shop.bin}{shop.contact && <><br />{shop.contact}</>}<br />{shop.phone}{shop.email && <><br />{shop.email}</>}</p>
            <a className="btn" href={waLink(shop.phone, `Здравствуйте! Это Cashemeriano, по заказу CM-${o.number}.`)} target="_blank" rel="noopener">Написать в WhatsApp</a>
          </div>
          {o.comment && <div className="card"><h3>Комментарий магазина</h3><p style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>{o.comment}</p></div>}
          <div className="card"><h3>История</h3>
            <p className="muted" style={{ margin: '8px 0 0' }}>{(o.order_events as { status: string; note: string; created_at: string }[]).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((e) => <span key={e.created_at + e.status} style={{ display: 'block' }}>{when(e.created_at)}: {ORDER_STATUS[e.status]?.[0]}{e.note && `, ${e.note}`}</span>)}</p>
          </div>
        </aside>
      </div>
    </>
  );
}

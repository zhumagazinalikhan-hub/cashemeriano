import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { money } from '@/lib/i18n';
import { ORDER_STATUS, when } from '@/lib/orders';

type Row = { id: string; number: number; status: string; pieces: number; total: number; created_at: string; shops: { name: string; city: string } | null };

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  let q = supabase.from('orders').select('id, number, status, pieces, total, created_at, shops(name, city)').order('created_at', { ascending: false }).limit(300);
  if (sp.status && ORDER_STATUS[sp.status]) q = q.eq('status', sp.status);
  const { data, error } = await q;
  const rows = (data ?? []) as unknown as Row[];
  return (
    <>
      <header className="head"><div><p className="eyebrow">Опт</p><h1>Заказы</h1></div></header>
      {error && <p className="flash err" role="alert">{error.message}</p>}
      <form className="filters">
        <select className="input" name="status" defaultValue={sp.status ?? ''} aria-label="Статус">
          <option value="">Все заказы</option>
          {Object.entries(ORDER_STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <button className="btn">Показать</button>
        <span className="muted">{rows.length} шт.</span>
      </form>
      <section className="card" style={{ padding: 8 }}>
        {rows.length === 0 ? <p className="muted" style={{ padding: 16 }}>Заказов пока нет.</p> : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th scope="col">Заказ</th><th scope="col">Магазин</th><th scope="col" className="num">Штук</th><th scope="col" className="num">Сумма</th><th scope="col">Статус</th></tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id}>
                    <td><Link href={`/orders/${o.id}`}><b style={{ fontWeight: 500 }}>CM-{o.number}</b></Link><br /><span className="muted">{when(o.created_at)}</span></td>
                    <td>{o.shops?.name}<br /><span className="muted">{o.shops?.city}</span></td>
                    <td className="num">{o.pieces}</td>
                    <td className="num">{money(o.total)}</td>
                    <td><span className={`chip ${ORDER_STATUS[o.status][1]}`}>{ORDER_STATUS[o.status][0]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

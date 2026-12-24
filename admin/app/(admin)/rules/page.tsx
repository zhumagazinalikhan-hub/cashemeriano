import { createClient } from '@/lib/supabase/server';
import { t } from '@/lib/i18n';
import SubmitButton from '@/components/SubmitButton';
import { saveRules } from './actions';

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const PARTS: Record<string, string> = { chest: 'Грудь, до', waist: 'Талия, до', hips: 'Бёдра, до', thigh: 'Обхват бедра, до', arm: 'Рукав', len: 'Длина вещи', inseam: 'Внутренний шов' };
const partsOf = (cat: string) => (cat === 'trousers' ? ['waist', 'hips', 'thigh', 'inseam'] : ['chest', 'waist', 'hips', 'arm', 'len']);

export default async function Rules({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: r }, { data: cats }] = await Promise.all([
    supabase.from('order_settings').select('*').maybeSingle(),
    supabase.from('categories').select('id, name').order('sort'),
  ]);
  const packs = (r?.packs ?? {}) as Record<string, Record<string, number>>;
  const chart = (r?.size_chart ?? {}) as Record<string, Record<string, Record<string, number>>>;
  return (
    <>
      <header className="head"><div><p className="eyebrow">Опт</p><h1>Правила заказа</h1></div></header>
      {sp.saved && <p className="flash" role="status">Сохранено. Сайт и приложение уже работают по новым правилам.</p>}
      {sp.error && <p className="flash err" role="alert">{sp.error}</p>}
      <form action={saveRules} className="stack" style={{ gap: 24 }}>
        <section className="card stack">
          <h2>Минимальный заказ</h2>
          <label className="f" style={{ maxWidth: 280 }}>Сумма одного заказа, ₸<input className="input" name="min_order" inputMode="numeric" defaultValue={new Intl.NumberFormat('ru-RU').format(Number(r?.min_order ?? 0))} /></label>
          <p className="muted" style={{ margin: 0 }}>0 значит без минимума. Считаются любые вещи и размеры вместе.</p>
        </section>
        <section className="card stack">
          <h2>Стандартный набор</h2>
          <p className="muted" style={{ margin: 0 }}>Столько штук добавляет кнопка «+ набор». Магазин может изменить каждый размер.</p>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th scope="col">Категория</th>{SIZES.map((s) => <th key={s} scope="col" style={{ textAlign: 'center' }}>{s}</th>)}</tr></thead>
              <tbody>
                {(cats ?? []).map((c) => (
                  <tr key={c.id}><th scope="row" style={{ textTransform: 'none', letterSpacing: 0, fontSize: 14 }}>{t(c.name)}</th>
                    {SIZES.map((s) => <td key={s} style={{ textAlign: 'center' }}><input className="input" style={{ width: 64, textAlign: 'center' }} name={`pack|${c.id}|${s}`} inputMode="numeric" defaultValue={packs[c.id]?.[s] ?? 0} aria-label={`${t(c.name)}, ${s}`} /></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card stack">
          <h2>Таблица размеров, см</h2>
          <p className="muted" style={{ margin: 0 }}>По ней сайт подбирает размер. Грудь, талия и бёдра: обхват тела, до которого подходит размер. Рукав, длина и внутренний шов: мерки самой вещи. 0 значит не учитывать.</p>
          {(cats ?? []).map((c) => (
            <div key={c.id} className="tbl-wrap">
              <h3>{t(c.name)}</h3>
              <table className="tbl">
                <thead><tr><th scope="col">Размер</th>{partsOf(c.id).map((k) => <th key={k} scope="col">{PARTS[k]}</th>)}</tr></thead>
                <tbody>
                  {SIZES.map((s) => (
                    <tr key={s}><th scope="row">{s}</th>{partsOf(c.id).map((k) => <td key={k}><input className="input" style={{ width: 72, textAlign: 'center' }} name={`chart|${c.id}|${s}|${k}`} inputMode="numeric" defaultValue={chart[c.id]?.[s]?.[k] ?? 0} aria-label={`${t(c.name)}, ${s}, ${PARTS[k]}`} /></td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </section>
        <section className="card stack">
          <h2>Остатки и связь</h2>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44 }}><input type="checkbox" name="preorder" defaultChecked={r?.preorder ?? true} style={{ width: 20, height: 20 }} />Принимать заказ на размеры, которых нет на складе</label>
          <label className="f" style={{ maxWidth: 280 }}>WhatsApp менеджера<input className="input" name="whatsapp" inputMode="tel" defaultValue={r?.whatsapp ?? ''} placeholder="7 7xx xxx xx xx" /></label>
          <p className="muted" style={{ margin: 0 }}>Если номер указан, у магазинов появится кнопка «Написать менеджеру».</p>
        </section>
        <div><SubmitButton>Сохранить</SubmitButton></div>
      </form>
    </>
  );
}

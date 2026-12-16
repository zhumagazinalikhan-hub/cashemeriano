import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { t } from '@/lib/i18n';
import { KINDS } from '@/lib/content';
import { createBlock, moveBlock, toggleBlock } from './actions';

const AUD: Record<string, string> = { all: 'Все', retail: 'Розница', b2b: 'Только B2B' };
const date = (d: string | null) => (d ? new Date(d).toLocaleDateString('ru-RU') : '');

export default async function Content({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: blocks }, { data: pages }] = await Promise.all([
    supabase.from('content_blocks').select('*').order('sort'),
    supabase.from('pages').select('slug, title, body, published, updated_at').order('slug'),
  ]);
  return (
    <>
      <header className="head"><div><p className="eyebrow">Контент сайта</p><h1>Главная и страницы</h1></div></header>
      {sp.error && <p className="flash err" role="alert">{sp.error}</p>}
      <div className="row">
        <section className="grow stack" aria-label="Блоки главной">
          <h2>Блоки главной</h2>
          <div className="blocklist">
            {(blocks ?? []).map((b, i, all) => {
              const period = [date(b.starts_at), date(b.ends_at)].filter(Boolean).join(' – ');
              return (
                <div key={b.id} className="block">
                  <div>
                    <Link href={`/content/blocks/${b.id}`} style={{ color: 'var(--ink)', fontWeight: 500, textDecoration: 'none' }}>{t(b.title) || KINDS[b.kind]}</Link>
                    <small>{KINDS[b.kind]} · {AUD[b.audience]}{period ? ` · ${period}` : ''}</small>
                  </div>
                  <form action={toggleBlock.bind(null, b.id, !b.visible)}>
                    <button className={`chip ${b.visible ? 'ok' : ''}`} style={{ border: 0, cursor: 'pointer' }} title="Нажмите, чтобы переключить">{b.visible ? 'Виден' : 'Скрыт'}</button>
                  </form>
                  <form action={moveBlock.bind(null, b.id, -1)}><button className="btn small" aria-label="Выше" disabled={i === 0}>↑</button></form>
                  <form action={moveBlock.bind(null, b.id, 1)}><button className="btn small" aria-label="Ниже" disabled={i === all.length - 1}>↓</button></form>
                  <Link href={`/content/blocks/${b.id}`} className="btn small">Изменить</Link>
                </div>
              );
            })}
          </div>
          <form action={createBlock} className="filters">
            <select className="input" name="kind" aria-label="Тип блока" defaultValue="promo">
              {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button className="btn">+ Добавить блок</button>
          </form>
        </section>
        <section className="aside card" aria-label="Страницы">
          <h2 style={{ paddingBottom: 8 }}>Страницы</h2>
          {(pages ?? []).map((p) => (
            <Link key={p.slug} href={`/content/pages/${p.slug}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderTop: '1px solid var(--line-soft)', textDecoration: 'none', color: 'var(--ink)' }}>
              <span>{t(p.title)}</span>
              <span className="muted">{p.body?.ru ? `обновлено ${new Date(p.updated_at).toLocaleDateString('ru-RU')}` : 'пусто'}</span>
            </Link>
          ))}
        </section>
      </div>
      <p className="muted">Изменения сохраняются в базе. Сайт начнёт брать отсюда тексты и баннеры, когда витрину переведём на базу (следующий шаг).</p>
    </>
  );
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { t } from '@/lib/i18n';
import { KINDS } from '@/lib/content';
import LangFields from '@/components/LangFields';
import ImageField from '@/components/ImageField';
import SubmitButton from '@/components/SubmitButton';
import ConfirmButton from '@/components/ConfirmButton';
import { deleteBlock, saveBlock } from '../../actions';

export default async function EditBlock({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: b } = await supabase.from('content_blocks').select('*').eq('id', id).maybeSingle();
  if (!b) notFound();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  const img = b.image_url && !/^https?:/.test(b.image_url) ? site + b.image_url : b.image_url;

  return (
    <>
      <header className="head"><div><p className="eyebrow"><Link href="/content">Контент сайта</Link> · {KINDS[b.kind]}</p><h1>{t(b.title) || KINDS[b.kind]}</h1></div></header>
      {sp.saved && <p className="flash" role="status">Сохранено.</p>}
      {sp.error && <p className="flash err" role="alert">Не сохранилось: {sp.error}</p>}
      <div className="row">
        <form action={saveBlock.bind(null, id)} className="grow card accent stack">
          <ImageField name="image_url" value={b.image_url} siteUrl={site} folder="content" />
          <LangFields fields={[
            { name: 'title', label: 'Заголовок', value: b.title },
            { name: 'subtitle', label: 'Подзаголовок', value: b.subtitle },
            { name: 'cta_text', label: 'Текст кнопки', value: b.cta_text },
          ]} />
          <div className="grid2">
            <label className="f">Куда ведёт кнопка<input className="input" name="cta_link" defaultValue={b.cta_link ?? ''} placeholder="/#shop" /></label>
            <label className="f">Показывать с<input className="input" type="date" name="starts_at" defaultValue={b.starts_at ?? ''} /></label>
            <label className="f">по<input className="input" type="date" name="ends_at" defaultValue={b.ends_at ?? ''} /></label>
          </div>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack">
            <legend className="muted" style={{ marginBottom: 6 }}>Кому показывать</legend>
            <div className="pills">
              {[['all', 'Все'], ['retail', 'Розница'], ['b2b', 'Только B2B']].map(([v, l]) => (
                <label key={v} className="pill"><input type="radio" name="audience" value={v} defaultChecked={b.audience === v} />{l}</label>
              ))}
            </div>
          </fieldset>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44 }}>
            <input type="checkbox" name="visible" defaultChecked={b.visible} style={{ width: 20, height: 20, accentColor: 'var(--terracotta)' }} /> Показывать на сайте
          </label>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}><SubmitButton>Сохранить</SubmitButton><Link href="/content" className="btn">К списку</Link></div>
        </form>
        <aside className="aside stack" aria-label="Предпросмотр">
          <span className="muted" style={{ textAlign: 'center' }}>Так увидит покупатель (после сохранения)</span>
          <div style={{ width: 280, margin: '0 auto', borderRadius: 36, border: '8px solid var(--ink)', background: 'var(--paper)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 0 10px', textAlign: 'center' }}><img src="/logo.png" alt="Cashemeriano" style={{ height: 32 }} /></div>
            <div style={{ position: 'relative', height: 340, background: 'var(--line-soft)' }}>
              {img && <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '60px 16px 18px', background: 'linear-gradient(transparent, rgba(46,29,23,.78))', color: 'var(--paper)' }}>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 30, lineHeight: 1 }}>{b.title?.ru}</div>
                {b.subtitle?.ru && <div style={{ fontSize: 12, marginTop: 6 }}>{b.subtitle.ru}</div>}
                {b.cta_text?.ru && <span style={{ display: 'inline-block', marginTop: 12, padding: '8px 14px', border: '1px solid var(--cream)', fontSize: 12 }}>{b.cta_text.ru}</span>}
              </div>
            </div>
            <div style={{ height: 80 }} />
          </div>
          <form action={deleteBlock.bind(null, id)}><ConfirmButton message="Удалить этот блок с главной?">Удалить блок</ConfirmButton></form>
        </aside>
      </div>
    </>
  );
}

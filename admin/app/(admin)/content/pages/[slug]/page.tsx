import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { t } from '@/lib/i18n';
import LangFields from '@/components/LangFields';
import SubmitButton from '@/components/SubmitButton';
import { savePage } from '../../actions';

export default async function EditPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: p } = await supabase.from('pages').select('*').eq('slug', slug).maybeSingle();
  if (!p) notFound();
  return (
    <>
      <header className="head"><div><p className="eyebrow"><Link href="/content">Контент сайта</Link> · страница</p><h1>{t(p.title)}</h1></div></header>
      {sp.saved && <p className="flash" role="status">Сохранено.</p>}
      {sp.error && <p className="flash err" role="alert">Не сохранилось: {sp.error}</p>}
      <form action={savePage.bind(null, slug)} className="card stack" style={{ maxWidth: 860 }}>
        <LangFields fields={[{ name: 'title', label: 'Заголовок', value: p.title }, { name: 'body', label: 'Текст страницы', value: p.body, multiline: true }]} />
        <p className="muted">Пустая строка начинает новый абзац. Строка, начинающаяся с «## », станет подзаголовком.</p>
        <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44 }}>
          <input type="checkbox" name="published" defaultChecked={p.published} style={{ width: 20, height: 20, accentColor: 'var(--terracotta)' }} /> Страница опубликована
        </label>
        <div><SubmitButton>Сохранить</SubmitButton></div>
      </form>
    </>
  );
}

'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/auth';
import { readI18n } from '@/lib/i18n';
import { KINDS } from '@/lib/content';


export async function createBlock(form: FormData) {
  await requireStaff();
  const supabase = await createClient();
  const kind = String(form.get('kind'));
  const { data: last } = await supabase.from('content_blocks').select('sort').order('sort', { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase
    .from('content_blocks')
    .insert({ kind: kind in KINDS ? kind : 'promo', title: { ru: KINDS[kind] ?? 'Новый блок' }, visible: false, sort: (last?.sort ?? 0) + 1 })
    .select('id')
    .single();
  if (error) redirect(`/content?error=${encodeURIComponent(error.message)}`);
  redirect(`/content/blocks/${data.id}`);
}

export async function saveBlock(id: string, form: FormData) {
  await requireStaff();
  const supabase = await createClient();
  const audience = String(form.get('audience'));
  const { error } = await supabase
    .from('content_blocks')
    .update({
      title: readI18n(form, 'title'),
      subtitle: readI18n(form, 'subtitle'),
      cta_text: readI18n(form, 'cta_text'),
      cta_link: String(form.get('cta_link') || '').trim() || null,
      image_url: String(form.get('image_url') || '') || null,
      audience: ['all', 'retail', 'b2b'].includes(audience) ? audience : 'all',
      starts_at: String(form.get('starts_at') || '') || null,
      ends_at: String(form.get('ends_at') || '') || null,
      visible: form.get('visible') === 'on',
    })
    .eq('id', id);
  if (error) redirect(`/content/blocks/${id}?error=${encodeURIComponent(error.message)}`);
  await supabase.from('audit_log').insert({ action: 'update', entity: 'content_block', entity_id: id });
  revalidatePath('/content');
  redirect(`/content/blocks/${id}?saved=1`);
}

export async function moveBlock(id: string, dir: -1 | 1) {
  await requireStaff();
  const supabase = await createClient();
  const { data } = await supabase.from('content_blocks').select('id, sort').order('sort');
  const list = data ?? [];
  const i = list.findIndex((b) => b.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((b, k) => supabase.from('content_blocks').update({ sort: k }).eq('id', b.id)));
  revalidatePath('/content');
}

export async function toggleBlock(id: string, visible: boolean) {
  await requireStaff();
  const supabase = await createClient();
  await supabase.from('content_blocks').update({ visible }).eq('id', id);
  revalidatePath('/content');
}

export async function deleteBlock(id: string) {
  await requireStaff();
  const supabase = await createClient();
  await supabase.from('content_blocks').delete().eq('id', id);
  revalidatePath('/content');
  redirect('/content');
}

export async function savePage(slug: string, form: FormData) {
  await requireStaff();
  const supabase = await createClient();
  const { error } = await supabase
    .from('pages')
    .update({ title: readI18n(form, 'title'), body: readI18n(form, 'body'), published: form.get('published') === 'on' })
    .eq('slug', slug);
  if (error) redirect(`/content/pages/${slug}?error=${encodeURIComponent(error.message)}`);
  await supabase.from('audit_log').insert({ action: 'update', entity: 'page', entity_id: slug });
  revalidatePath('/content');
  redirect(`/content/pages/${slug}?saved=1`);
}

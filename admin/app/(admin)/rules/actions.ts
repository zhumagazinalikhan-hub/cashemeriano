'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/auth';

const num = (v: unknown, max: number) => Math.min(max, parseInt(String(v ?? '').replace(/\D/g, ''), 10) || 0);

export async function saveRules(form: FormData) {
  await requireStaff();
  const packs: Record<string, Record<string, number>> = {};
  const size_chart: Record<string, Record<string, Record<string, number>>> = {};
  for (const [k, v] of form.entries()) {
    const [p, cat, size, part] = k.split('|');
    if (p === 'pack' && cat && size) (packs[cat] ??= {})[size] = num(v, 99);
    if (p === 'chart' && cat && size && part) ((size_chart[cat] ??= {})[size] ??= {})[part] = num(v, 250);
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('order_settings')
    .update({ min_order: num(form.get('min_order'), 999_999_999), packs, size_chart, preorder: form.get('preorder') === 'on', whatsapp: String(form.get('whatsapp') ?? '').replace(/\D/g, '') || null })
    .eq('id', true)
    .select('id');
  if (error || !data?.length) redirect('/rules?error=' + encodeURIComponent(error?.message ?? 'Менять правила могут владелец и менеджер.'));
  await supabase.from('audit_log').insert({ action: 'update', entity: 'order_settings' });
  revalidatePath('/rules');
  redirect('/rules?saved=1');
}

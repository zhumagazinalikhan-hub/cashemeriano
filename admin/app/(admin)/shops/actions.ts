'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/auth';

export async function decideShop(id: string, form: FormData) {
  await requireStaff();
  const status = String(form.get('status'));
  if (!['approved', 'rejected', 'blocked'].includes(status)) return;
  const tier = String(form.get('tier') || '');
  if (status === 'approved' && !tier) redirect('/shops?error=' + encodeURIComponent('Выберите уровень цен.'));
  const supabase = await createClient();
  const { data, error } = await supabase.from('shops').update(status === 'approved' ? { status, tier_code: tier } : { status }).eq('id', id).select('id');
  if (error || !data?.length) redirect('/shops?error=' + encodeURIComponent(error?.message ?? 'Одобрять магазины могут владелец и менеджер.'));
  await supabase.from('audit_log').insert({ action: status, entity: 'shop', entity_id: id });
  revalidatePath('/shops');
  redirect('/shops?saved=1');
}

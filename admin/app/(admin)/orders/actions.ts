'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/auth';
import { ORDER_STATUS } from '@/lib/orders';

export async function saveDelivery(id: string, form: FormData) {
  await requireStaff();
  const v = (k: string, n: number) => String(form.get(k) ?? '').trim().slice(0, n);
  const url = v('track_url', 500);
  if (url && !/^https:\/\/[^\s"<>]+$/.test(url)) redirect(`/orders/${id}?error=${encodeURIComponent('Ссылка для отслеживания должна начинаться с https://')}`);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('orders')
    .update({ carrier: v('carrier', 80), track_no: v('track_no', 80), track_url: url, place: v('place', 160), eta: v('eta', 10) || null })
    .eq('id', id)
    .select('id');
  if (error || !data?.length) redirect(`/orders/${id}?error=${encodeURIComponent(error?.message ?? 'Менять доставку могут владелец и менеджер.')}`);
  await supabase.from('audit_log').insert({ action: 'delivery', entity: 'order', entity_id: id });
  revalidatePath('/orders');
  redirect(`/orders/${id}?saved=delivery`);
}

/** `from` guards against two managers pressing the button at once. */
export async function setOrderStatus(id: string, from: string, to: string) {
  await requireStaff();
  if (!ORDER_STATUS[to]) return;
  const supabase = await createClient();
  const { data, error } = await supabase.from('orders').update({ status: to }).eq('id', id).eq('status', from).select('id');
  if (error) redirect(`/orders/${id}?error=${encodeURIComponent(error.message)}`);
  if (!data?.length) redirect(`/orders/${id}?error=${encodeURIComponent('Статус не изменён: его уже поменял другой сотрудник или у вас нет прав.')}`);
  await supabase.from('audit_log').insert({ action: to, entity: 'order', entity_id: id });
  revalidatePath('/orders');
  redirect(`/orders/${id}?saved=1`);
}

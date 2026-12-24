'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/auth';
import { ORDER_STATUS } from '@/lib/orders';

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

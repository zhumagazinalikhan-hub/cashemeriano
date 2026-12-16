'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/auth';

export async function addStaff(form: FormData) {
  const me = await requireStaff();
  if (me.role !== 'owner') redirect('/team?error=' + encodeURIComponent('Добавлять сотрудников может только владелец.'));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('add_staff_by_email', {
    p_email: String(form.get('email') ?? ''),
    p_role: String(form.get('role') ?? 'manager'),
    p_name: String(form.get('name') ?? ''),
  });
  if (error) redirect('/team?error=' + encodeURIComponent(error.message));
  if (data === 'not_registered') redirect('/team?error=' + encodeURIComponent('Такой почты нет. Пусть сотрудник сначала создаст аккаунт на странице входа.'));
  revalidatePath('/team');
  redirect('/team?saved=1');
}

export async function removeStaff(userId: string) {
  const me = await requireStaff();
  if (me.role !== 'owner' || me.user_id === userId) return;
  const supabase = await createClient();
  await supabase.from('staff').delete().eq('user_id', userId);
  revalidatePath('/team');
}

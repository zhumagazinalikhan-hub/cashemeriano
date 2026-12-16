import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';

export type Staff = { user_id: string; name: string; role: 'owner' | 'manager' | 'content'; email: string };

/** Returns the signed-in staff member, or sends the visitor to /login or /no-access. */
export async function requireStaff(): Promise<Staff> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/login');
  const { data: staff } = await supabase.from('staff').select('user_id, name, role').eq('user_id', data.user.id).maybeSingle();
  if (!staff) redirect('/no-access');
  return { ...staff, email: data.user.email ?? '' } as Staff;
}

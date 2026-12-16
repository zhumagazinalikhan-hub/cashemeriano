import { createClient } from '@/lib/supabase/server';

export default async function NoAccess() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return (
    <main className="login">
      <div className="card">
        <img src="/logo.png" alt="Cashemeriano" />
        <h1 style={{ fontSize: 30, textAlign: 'center' }}>Доступ ещё не открыт</h1>
        <p>Вы вошли как <b>{data.user?.email}</b>. Попросите владельца добавить эту почту в разделе «Команда».</p>
        <form action="/auth/signout" method="post"><button className="btn" style={{ width: '100%' }}>Выйти</button></form>
      </div>
    </main>
  );
}

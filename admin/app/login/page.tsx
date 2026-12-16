'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email')).trim();
    const password = String(f.get('password'));
    setBusy(true);
    setMsg(null);
    const supabase = createClient();
    if (mode === 'in') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg({ text: 'Неверная почта или пароль.', err: true });
      router.replace('/');
      router.refresh();
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/login` } });
      setBusy(false);
      if (error) return setMsg({ text: error.message, err: true });
      if (data.session) {
        router.replace('/');
        router.refresh();
      } else {
        setMsg({ text: 'Мы отправили письмо для подтверждения почты. Подтвердите её и войдите.' });
        setMode('in');
      }
    }
  }

  return (
    <main className="login">
      <form className="card" onSubmit={submit}>
        <img src="/logo.png" alt="Cashemeriano" />
        <h1 style={{ fontSize: 30, textAlign: 'center' }}>{mode === 'in' ? 'Вход в админку' : 'Новый сотрудник'}</h1>
        {msg && <p className={msg.err ? 'flash err' : 'flash'} role="status">{msg.text}</p>}
        <label className="f">Почта<input className="input" name="email" type="email" autoComplete="email" required /></label>
        <label className="f">Пароль<input className="input" name="password" type="password" minLength={8} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required /></label>
        <button className="btn primary" disabled={busy}>{busy ? 'Подождите…' : mode === 'in' ? 'Войти' : 'Создать аккаунт'}</button>
        <button type="button" className="btn" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }}>
          {mode === 'in' ? 'У меня ещё нет аккаунта' : 'У меня уже есть аккаунт'}
        </button>
        {mode === 'up' && <p className="muted">После регистрации владелец добавит вас в команду, и откроется доступ.</p>}
      </form>
    </main>
  );
}

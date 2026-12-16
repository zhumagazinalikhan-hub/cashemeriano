import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/auth';
import SubmitButton from '@/components/SubmitButton';
import { addStaff, removeStaff } from './actions';

const ROLE: Record<string, string> = { owner: 'Владелец', manager: 'Менеджер', content: 'Контент-менеджер' };

export default async function Team({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const me = await requireStaff();
  const supabase = await createClient();
  const { data: staff } = await supabase.from('staff').select('user_id, name, email, role, created_at').order('created_at');
  return (
    <>
      <header className="head"><div><p className="eyebrow">Настройки</p><h1>Команда и права</h1></div></header>
      {sp.saved && <p className="flash" role="status">Сотрудник добавлен.</p>}
      {sp.error && <p className="flash err" role="alert">{sp.error}</p>}
      <div className="row">
        <section className="grow card" style={{ padding: 8 }}>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th scope="col" style={{ width: '34%' }}>Сотрудник</th><th scope="col" style={{ width: '36%' }}>Почта</th><th scope="col" style={{ width: '18%' }}>Роль</th><th scope="col" style={{ width: '12%' }}><span className="sr">Действия</span></th></tr></thead>
              <tbody>
                {(staff ?? []).map((s) => (
                  <tr key={s.user_id}>
                    <td>{s.name || '—'}{s.user_id === me.user_id && <span className="muted"> (вы)</span>}</td>
                    <td>{s.email ?? '—'}</td>
                    <td><span className="chip">{ROLE[s.role]}</span></td>
                    <td>{me.role === 'owner' && s.user_id !== me.user_id && <form action={removeStaff.bind(null, s.user_id)}><button className="btn small danger">Убрать</button></form>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        {me.role === 'owner' && (
          <form action={addStaff} className="aside card accent stack">
            <h2>Добавить сотрудника</h2>
            <p className="muted">Сначала сотрудник создаёт аккаунт на странице входа, затем вы добавляете его почту здесь.</p>
            <label className="f">Почта<input className="input" type="email" name="email" required /></label>
            <label className="f">Имя<input className="input" name="name" /></label>
            <label className="f">Роль
              <select className="input" name="role" defaultValue="manager">
                <option value="manager">Менеджер: товары, контент, заказы</option>
                <option value="content">Контент-менеджер: товары и контент</option>
                <option value="owner">Владелец: всё, включая команду</option>
              </select>
            </label>
            <SubmitButton>Добавить</SubmitButton>
          </form>
        )}
      </div>
    </>
  );
}

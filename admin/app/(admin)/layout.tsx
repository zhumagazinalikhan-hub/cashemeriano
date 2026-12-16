import Nav from '@/components/Nav';
import { requireStaff } from '@/lib/auth';

const ROLE = { owner: 'Владелец', manager: 'Менеджер', content: 'Контент-менеджер' } as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff();
  return (
    <div className="shell">
      <nav className="side" aria-label="Разделы админки">
        <div className="brand">
          <img src="/ram.png" alt="" />
          <div><b>Cashemeriano</b><small>Админка</small></div>
        </div>
        <Nav />
        <div className="me">
          <span>{me.name || me.email}<br /><small>{ROLE[me.role]}</small></span>
          <form action="/auth/signout" method="post"><button style={{ width: '100%' }}>Выйти</button></form>
        </div>
      </nav>
      <main className="main">{children}</main>
    </div>
  );
}

-- Owners add colleagues by the e-mail they registered with in the admin.
alter table public.staff add column if not exists email text;

create or replace function public.add_staff_by_email(p_email text, p_role text default 'manager', p_name text default '')
returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if not private.is_owner() then
    raise exception 'Только владелец может добавлять сотрудников';
  end if;
  if p_role not in ('owner', 'manager', 'content') then
    raise exception 'Неизвестная роль %', p_role;
  end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if uid is null then
    return 'not_registered';
  end if;
  insert into public.staff (user_id, email, role, name)
  values (uid, lower(trim(p_email)), p_role, coalesce(p_name, ''))
  on conflict (user_id) do update set role = excluded.role, email = excluded.email,
    name = case when excluded.name = '' then public.staff.name else excluded.name end;
  return 'ok';
end; $$;

revoke execute on function public.add_staff_by_email(text, text, text) from public, anon;
grant execute on function public.add_staff_by_email(text, text, text) to authenticated;

-- Keep the access helpers out of the exposed API schema (no /rest/v1/rpc endpoint for them).
create schema if not exists private;
grant usage on schema private to anon, authenticated;
alter function public.is_staff() set schema private;
alter function public.is_owner() set schema private;

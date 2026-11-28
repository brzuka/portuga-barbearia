create table if not exists public.portuga_service_blocks (
  service_name text primary key,
  created_at timestamptz not null default now()
);

alter table public.portuga_service_blocks enable row level security;
revoke all on public.portuga_service_blocks from anon, authenticated;
grant all on public.portuga_service_blocks to service_role;

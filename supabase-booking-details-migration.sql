alter table public.portuga_slots add column if not exists customer_name text;
alter table public.portuga_slots add column if not exists services text[] not null default '{}'::text[];

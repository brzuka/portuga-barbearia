create table if not exists public.portuga_slots (
  appointment_date date not null,
  appointment_time text not null,
  slot_type text not null check (slot_type in ('booking','blocked')),
  customer_name text,
  services text[] not null default '{}'::text[],
  created_at timestamptz not null default now(),
  primary key (appointment_date, appointment_time)
);

alter table public.portuga_slots add column if not exists customer_name text;
alter table public.portuga_slots add column if not exists services text[] not null default '{}'::text[];

alter table public.portuga_slots drop constraint if exists portuga_slots_appointment_time_check;
alter table public.portuga_slots add constraint portuga_slots_appointment_time_check
  check (appointment_time in (
    '09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30',
    '13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30',
    '17:00','17:30','18:00','18:30','19:00'
  ));

alter table public.portuga_slots enable row level security;
revoke all on public.portuga_slots from anon, authenticated;
grant all on public.portuga_slots to service_role;

create table if not exists public.portuga_service_blocks (
  service_name text primary key,
  created_at timestamptz not null default now()
);

alter table public.portuga_service_blocks enable row level security;
revoke all on public.portuga_service_blocks from anon, authenticated;
grant all on public.portuga_service_blocks to service_role;

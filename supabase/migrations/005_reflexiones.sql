-- Reflexiones: bitácora de reflexiones y pensamientos asociados a cada día,
-- y momento del día (mañana, tarde, noche) para ordenar las tareas del Inicio.

-- Momento del día de una tarea ------------------------------------------------
alter table public.tasks add column if not exists day_part text;
alter table public.tasks drop constraint if exists tasks_day_part_check;
alter table public.tasks
  add constraint tasks_day_part_check check (day_part is null or day_part in ('manana', 'tarde', 'noche'));

-- Bitácora --------------------------------------------------------------------
create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Día al que pertenece la entrada (hora de Argentina).
  date date not null default current_date,
  body text not null,
  -- Etiqueta opcional: gratitud, oración, familia, trabajo, etc.
  tag text,
  -- Lectura del día cuando se escribió, para releerla con su contexto.
  gospel_ref text,
  saint text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reflections_body_check check (char_length(trim(body)) > 0)
);
create index if not exists reflections_user_date_idx on public.reflections (user_id, date desc, created_at desc);

drop trigger if exists reflections_set_updated_at on public.reflections;
create trigger reflections_set_updated_at before update on public.reflections
  for each row execute function public.set_updated_at();

alter table public.reflections enable row level security;
drop policy if exists "reflections_select_own" on public.reflections;
create policy "reflections_select_own" on public.reflections for select using (user_id = auth.uid());
drop policy if exists "reflections_insert_own" on public.reflections;
create policy "reflections_insert_own" on public.reflections for insert with check (user_id = auth.uid());
drop policy if exists "reflections_update_own" on public.reflections;
create policy "reflections_update_own" on public.reflections
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "reflections_delete_own" on public.reflections;
create policy "reflections_delete_own" on public.reflections for delete using (user_id = auth.uid());

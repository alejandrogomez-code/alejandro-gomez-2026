-- Trabajo › Clientes: ficha de cada cliente, sus tareas con estado y su cuenta corriente.

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  cuit text,
  contact_name text,
  email text,
  phone text,
  address text,
  notes text,
  status text not null default 'activo' check (status in ('activo', 'inactivo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clients_name_check check (char_length(trim(name)) > 0)
);
create index if not exists clients_user_idx on public.clients (user_id, name);

create table if not exists public.client_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  title text not null,
  notes text,
  due_date date,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint client_tasks_title_check check (char_length(trim(title)) > 0)
);
create index if not exists client_tasks_client_idx on public.client_tasks (client_id, status, due_date);
create index if not exists client_tasks_user_idx on public.client_tasks (user_id, due_date);

-- Cuenta corriente: facturas (debe) y pagos (haber) de cada cliente.
create table if not exists public.client_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  date date not null default current_date,
  kind text not null check (kind in ('factura', 'pago')),
  number text,
  description text,
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null default 'ARS' check (currency in ('ARS', 'USD')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists client_movements_client_idx on public.client_movements (client_id, date);

do $$
declare t text;
begin
  foreach t in array array['clients', 'client_tasks', 'client_movements'] loop
    execute format('drop trigger if exists %1$s_set_updated_at on public.%1$s', t);
    execute format('create trigger %1$s_set_updated_at before update on public.%1$s for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%1$s enable row level security', t);
    execute format('drop policy if exists "%1$s_select_own" on public.%1$s', t);
    execute format('create policy "%1$s_select_own" on public.%1$s for select using (user_id = auth.uid())', t);
    execute format('drop policy if exists "%1$s_insert_own" on public.%1$s', t);
    execute format('create policy "%1$s_insert_own" on public.%1$s for insert with check (user_id = auth.uid())', t);
    execute format('drop policy if exists "%1$s_update_own" on public.%1$s', t);
    execute format('create policy "%1$s_update_own" on public.%1$s for update using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('drop policy if exists "%1$s_delete_own" on public.%1$s', t);
    execute format('create policy "%1$s_delete_own" on public.%1$s for delete using (user_id = auth.uid())', t);
  end loop;
end $$;

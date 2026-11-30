-- Adjuntos de las tareas de clientes: archivos en un bucket privado de Storage,
-- dentro de una carpeta por usuario (<user_id>/<task_id>/<archivo>).

insert into storage.buckets (id, name, public, file_size_limit)
values ('client-files', 'client-files', false, 26214400)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "client_files_select_own" on storage.objects;
create policy "client_files_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'client-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "client_files_insert_own" on storage.objects;
create policy "client_files_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'client-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "client_files_delete_own" on storage.objects;
create policy "client_files_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'client-files' and (storage.foldername(name))[1] = auth.uid()::text);

create table if not exists public.client_task_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  task_id uuid not null references public.client_tasks (id) on delete cascade,
  name text not null,
  path text not null unique,
  size bigint,
  mime_type text,
  created_at timestamptz not null default now()
);
create index if not exists client_task_files_task_idx on public.client_task_files (task_id, created_at);
create index if not exists client_task_files_client_idx on public.client_task_files (client_id);

alter table public.client_task_files enable row level security;
drop policy if exists "client_task_files_select_own" on public.client_task_files;
create policy "client_task_files_select_own" on public.client_task_files for select using (user_id = auth.uid());
drop policy if exists "client_task_files_insert_own" on public.client_task_files;
create policy "client_task_files_insert_own" on public.client_task_files for insert with check (user_id = auth.uid());
drop policy if exists "client_task_files_delete_own" on public.client_task_files;
create policy "client_task_files_delete_own" on public.client_task_files for delete using (user_id = auth.uid());

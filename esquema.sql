-- =============================================================
--  Base de datos de "Mis libros"
--  Pega TODO este texto en Supabase > SQL Editor > New query
--  y pulsa "Run". Solo hay que hacerlo una vez.
-- =============================================================

create table if not exists public.libros (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  titulo        text not null,
  serie         text,
  numero_serie  numeric,
  autor         text,
  anio          integer,
  sinopsis      text,
  -- Lista de personajes: [{"nombre": "...", "resumen": "..."}]
  personajes    jsonb not null default '[]'::jsonb,
  leido         boolean not null default false,
  deseado       boolean not null default false,
  notas         text,
  creado        timestamptz not null default now(),
  actualizado   timestamptz not null default now()
);

create index if not exists libros_user_id_idx on public.libros (user_id);

-- Actualiza la fecha de modificación automáticamente
create or replace function public.libros_marcar_actualizado()
returns trigger language plpgsql as $$
begin
  new.actualizado := now();
  return new;
end;
$$;

drop trigger if exists libros_actualizado on public.libros;
create trigger libros_actualizado
  before update on public.libros
  for each row execute function public.libros_marcar_actualizado();

-- ---------------------------------------------------------------
--  Seguridad: cada usuario solo ve y toca SUS libros.
--  Sin iniciar sesión no se puede leer ni escribir nada.
-- ---------------------------------------------------------------
alter table public.libros enable row level security;

drop policy if exists "ver mis libros"      on public.libros;
drop policy if exists "crear mis libros"    on public.libros;
drop policy if exists "editar mis libros"   on public.libros;
drop policy if exists "borrar mis libros"   on public.libros;

create policy "ver mis libros" on public.libros
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "crear mis libros" on public.libros
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "editar mis libros" on public.libros
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "borrar mis libros" on public.libros
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.libros from anon;
grant select, insert, update, delete on public.libros to authenticated;

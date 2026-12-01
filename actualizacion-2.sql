-- =============================================================
--  Actualización 2: «Lista de deseos»
--  Pega TODO este texto en Supabase > SQL Editor > New query
--  y pulsa "Run". Solo hay que hacerlo una vez.
--  No borra nada: tus libros se quedan como están.
-- =============================================================

alter table public.libros add column if not exists deseado boolean not null default false;

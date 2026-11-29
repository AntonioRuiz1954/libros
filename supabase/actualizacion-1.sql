-- =============================================================
--  Actualización 1: campos "Leído" y "Mis notas"
--  Pega TODO este texto en Supabase > SQL Editor > New query
--  y pulsa "Run". Solo hay que hacerlo una vez.
--  No borra nada: tus libros se quedan como están.
-- =============================================================

alter table public.libros add column if not exists leido boolean not null default false;
alter table public.libros add column if not exists notas text;

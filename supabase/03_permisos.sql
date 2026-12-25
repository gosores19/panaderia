-- ═══════════════════════════════════════════════════════════════
-- DaleTec Panadería · 3 de 4 · Permisos (solo en Supabase)
-- Nadie lee las tablas directamente: solo mediante las funciones panaderia_*.
-- ═══════════════════════════════════════════════════════════════
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'panaderia' loop
    execute format('alter table panaderia.%I enable row level security', t.tablename);
  end loop;
end $$;
revoke all on schema panaderia from public, anon, authenticated;
revoke all on all tables in schema panaderia from public, anon, authenticated;
revoke all on all functions in schema panaderia from public, anon, authenticated;

do $$ declare f record; begin
  for f in select p.oid::regprocedure::text firma, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'panaderia\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.firma);
    execute format('grant execute on function %s to authenticated', f.firma);
    if f.proname in ('panaderia_web','panaderia_dias','panaderia_pedir','panaderia_consultar','panaderia_informar_adelanto','panaderia_foto','panaderia_puede_subir') then
      execute format('grant execute on function %s to anon', f.firma);
    end if;
  end loop;
end $$;

-- Fotos de referencia que suben los clientes: carpeta privada, solo JPG de hasta 1 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('panaderia-referencias', 'panaderia-referencias', false, 1048576, array['image/jpeg']) on conflict (id) do nothing;
create policy "panaderia: subir foto del pedido" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'panaderia-referencias' and public.panaderia_puede_subir(name));
create policy "panaderia: el personal ve las fotos" on storage.objects for select to authenticated
  using (bucket_id = 'panaderia-referencias' and public.panaderia_ve_foto(name));

-- ═══════════════════════════════════════════════════════════════
-- DaleTec Panadería · 2 de 4 · Reglas del negocio
-- La web y el panel solo hablan con la base mediante las funciones
-- public.panaderia_*. Todas reciben y devuelven un JSON.
-- ═══════════════════════════════════════════════════════════════

-- ── Ayudas internas ──────────────────────────────────────────────
create or replace function panaderia.ahora() returns timestamp language sql stable
as $$ select now() at time zone 'America/Lima' $$;
create or replace function panaderia.hoy() returns date language sql stable
as $$ select (now() at time zone 'America/Lima')::date $$;

create or replace function panaderia.negocio(p jsonb) returns panaderia.negocios language plpgsql stable
as $$ declare n panaderia.negocios; begin
  select * into n from panaderia.negocios where slug = p->>'negocio';
  if n.id is null then raise exception 'No encontramos esa panadería.'; end if;
  return n;
end $$;

create or replace function panaderia.rol_en(n uuid) returns text language sql stable
as $$ select coalesce(
  (select rol from panaderia.personal where negocio_id = n and usuario_id = auth.uid()),
  (select 'dueno' from panaderia.negocios where id = n and demo)) $$;

-- Devuelve la panadería si quien llama trabaja ahí. Si no, corta la operación.
create or replace function panaderia.exigir(p jsonb, solo_dueno boolean default false) returns panaderia.negocios language plpgsql stable
as $$ declare n panaderia.negocios := panaderia.negocio(p); r text := panaderia.rol_en(n.id); begin
  if r is null then raise exception 'Tu cuenta no tiene acceso a esta panadería.'; end if;
  if solo_dueno and r <> 'dueno' then raise exception 'Solo el dueño puede hacer esto.'; end if;
  return n;
end $$;

create or replace function panaderia.texto(v text, maximo int) returns text language sql immutable
as $$ select nullif(left(btrim(regexp_replace(coalesce(v,''), '\s+', ' ', 'g')), maximo), '') $$;

create or replace function panaderia.pagado(ped uuid) returns numeric language sql stable
as $$ select coalesce(sum(monto), 0) from panaderia.pagos where pedido_id = ped $$;

-- El adelanto se redondea al sol entero para que sea fácil de yapear
create or replace function panaderia.calcular_adelanto(total numeric, pct int) returns numeric language sql immutable
as $$ select least(total, ceil(total * pct / 100.0)) $$;

-- Un pedido sin adelanto se cancela solo al vencer su plazo
create or replace function panaderia.liberar(n uuid) returns void language sql
as $$ update panaderia.pedidos set estado = 'cancelado', motivo = 'Venció el plazo del adelanto', actualizado_en = clock_timestamp()
      where negocio_id = n and estado = 'por_confirmar' and vence_en < now() $$;

-- Cuánto hay comprometido ese día. Lo que está por cotizar todavía no ocupa cupo.
create or replace function panaderia.carga(n uuid, f date, out tortas int, out bocaditos int) language sql stable
as $$ select coalesce(sum(i.unidades * i.cantidad) filter (where i.tipo = 'torta'), 0)::int,
             coalesce(sum(i.unidades * i.cantidad) filter (where i.tipo = 'bocadito'), 0)::int
      from panaderia.pedidos p join panaderia.pedido_items i on i.pedido_id = p.id
      where p.negocio_id = n and p.fecha = f and p.estado not in ('por_cotizar','cancelado') $$;

-- ¿Se puede recoger ese día (y a esa hora)? Devuelve el motivo si no se puede, o null si sí.
create or replace function panaderia.revisar_dia(n panaderia.negocios, f date, h int, tortas int, bocaditos int) returns text language plpgsql stable
as $$ declare
  d panaderia.dias_especiales; c record; anticipa int; tt int; tb int;
begin
  if f is null then return 'Elige el día de recojo.'; end if;
  if f < panaderia.hoy() then return 'Esa fecha ya pasó.'; end if;
  if f > panaderia.hoy() + 60 then return 'Recibimos pedidos hasta con 60 días de anticipación.'; end if;
  if h is not null and (h < n.abre or h >= n.cierra) then return 'A esa hora la tienda está cerrada.'; end if;
  select * into d from panaderia.dias_especiales where negocio_id = n.id and fecha = f;
  if d.cerrado then return coalesce(d.motivo, 'Ese día no atendemos.'); end if;
  anticipa := greatest(case when tortas > 0 then n.horas_tortas else 0 end, case when bocaditos > 0 then n.horas_bocaditos else 0 end);
  if f + make_interval(hours => coalesce(h, n.cierra - 1)) < panaderia.ahora() + make_interval(hours => anticipa) then
    return format('Este pedido necesita %s horas de anticipación.', anticipa);
  end if;
  tt := coalesce(d.tope_tortas, n.tope_tortas); tb := coalesce(d.tope_bocaditos, n.tope_bocaditos);
  select * into c from panaderia.carga(n.id, f);
  if tortas > 0 and c.tortas + tortas > tt then
    return case when tortas > tt then format('Hacemos hasta %s tortas por día. Escríbenos para coordinar.', tt) else 'Ya no quedan cupos de tortas ese día.' end;
  end if;
  if bocaditos > 0 and c.bocaditos + bocaditos > tb then
    return case when bocaditos > tb then format('Hacemos hasta %s bocaditos por día. Escríbenos para coordinar.', tb) else 'Ya no quedan cupos de bocaditos ese día.' end;
  end if;
  return null;
end $$;

create or replace function panaderia.catalogo(n uuid, todo boolean) returns jsonb language sql stable
as $$ select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nombre', c.nombre, 'descripcion', c.descripcion, 'tipo', c.tipo,
    'productos', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'clave', p.clave, 'nombre', p.nombre, 'descripcion', p.descripcion,
        'sabores', p.sabores, 'a_cotizar', p.a_cotizar, 'activo', p.activo,
        'variantes', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'nombre', v.nombre, 'unidades', v.unidades, 'precio', v.precio) order by v.orden, v.id), '[]')
                      from panaderia.variantes v where v.producto_id = p.id and v.activo)) order by p.orden, p.id), '[]')
      from panaderia.productos p where p.categoria_id = c.id and (todo or p.activo))) order by c.orden, c.id), '[]')
  from panaderia.categorias c where c.negocio_id = n $$;

create or replace function panaderia.items_de(ped uuid) returns jsonb language sql stable
as $$ select coalesce(jsonb_agg(jsonb_build_object('id', id, 'tipo', tipo, 'nombre', nombre, 'variante', variante, 'unidades', unidades, 'cantidad', cantidad,
    'precio', precio, 'sabor', sabor, 'dedicatoria', dedicatoria, 'detalle', detalle, 'foto', foto) order by id), '[]')
  from panaderia.pedido_items where pedido_id = ped $$;

-- Lo que ve el cliente de su pedido
create or replace function panaderia.vista_cliente(x panaderia.pedidos) returns jsonb language sql stable
as $$ select jsonb_build_object('codigo', x.codigo, 'estado', x.estado, 'nombre', x.nombre, 'fecha', x.fecha, 'hora', x.hora, 'nota', x.nota,
    'total', x.total, 'adelanto', x.adelanto, 'pagado', panaderia.pagado(x.id), 'operacion', x.operacion, 'vence_en', x.vence_en, 'motivo', x.motivo,
    'items', (select coalesce(jsonb_agg(i - 'foto' || jsonb_build_object('con_foto', i->>'foto' is not null)), '[]') from jsonb_array_elements(panaderia.items_de(x.id)) i)) $$;

create or replace function panaderia.vista_panel(x panaderia.pedidos) returns jsonb language sql stable
as $$ select to_jsonb(x) - 'negocio_id' - 'creado_por' || jsonb_build_object('pagado', panaderia.pagado(x.id), 'items', panaderia.items_de(x.id),
    'pagos', (select coalesce(jsonb_agg(jsonb_build_object('monto', monto, 'medio', medio, 'operacion', operacion, 'creado_en', creado_en) order by id), '[]') from panaderia.pagos where pedido_id = x.id)) $$;

create or replace function panaderia.nuevo_codigo(n uuid) returns text language plpgsql
as $$ declare letras constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; c text; begin
  loop
    select string_agg(substr(letras, 1 + floor(random() * length(letras))::int, 1), '') into c from generate_series(1, 5);
    exit when not exists (select 1 from panaderia.pedidos where negocio_id = n and codigo = c);
  end loop;
  return c;
end $$;

-- Crea el pedido. El navegador solo manda qué producto y cuánto: los precios salen de aquí.
create or replace function panaderia.guardar_pedido(n panaderia.negocios, p jsonb, de_panel boolean) returns panaderia.pedidos language plpgsql
as $$ declare
  x panaderia.pedidos; it jsonb; v record; cant int; pr numeric; falta boolean := false; suma numeric := 0;
  tortas int := 0; bocaditos int := 0; f date; h int; cel text; motivo text; filas jsonb := '[]'; sab text; ori text;
begin
  f := (p->>'fecha')::date; h := (p->>'hora')::int;
  cel := regexp_replace(coalesce(p->>'celular',''), '\D', '', 'g');
  if length(cel) = 11 and left(cel, 2) = '51' then cel := substr(cel, 3); end if;
  if length(coalesce(panaderia.texto(p->>'nombre', 80), '')) < 3 then raise exception 'Escribe el nombre de quien recoge.'; end if;
  if cel !~ '^9\d{8}$' and not (de_panel and cel = '') then raise exception 'Escribe un celular de 9 dígitos que empiece con 9.'; end if;
  if h is null then raise exception 'Elige la hora de recojo.'; end if;
  if coalesce(jsonb_typeof(p->'items'), '') <> 'array' or jsonb_array_length(p->'items') = 0 then raise exception 'El pedido está vacío.'; end if;
  if jsonb_array_length(p->'items') > 20 then raise exception 'Son demasiados productos en un solo pedido. Escríbenos para coordinar.'; end if;

  for it in select * from jsonb_array_elements(p->'items') loop
    select va.id, va.nombre variante, va.unidades, va.precio, pr2.id producto_id, pr2.nombre, pr2.sabores, pr2.a_cotizar, c.tipo into v
      from panaderia.variantes va join panaderia.productos pr2 on pr2.id = va.producto_id join panaderia.categorias c on c.id = pr2.categoria_id
      where va.id = (it->>'variante')::bigint and va.negocio_id = n.id and va.activo and pr2.activo;
    if v.id is null then raise exception 'Uno de los productos ya no está disponible. Quítalo y elige otro.'; end if;
    if v.tipo = 'vitrina' then raise exception 'El pan del día se compra en la tienda, no por encargo.'; end if;
    cant := coalesce((it->>'cantidad')::int, 1);
    if cant < 1 or cant > 50 then raise exception 'Revisa la cantidad de %.', v.nombre; end if;
    sab := panaderia.texto(it->>'sabor', 60);
    if cardinality(v.sabores) > 0 and (sab is null or not sab = any(v.sabores)) then raise exception 'Elige el sabor de %.', v.nombre; end if;
    pr := case when v.a_cotizar or v.precio is null then (case when de_panel then nullif(it->>'precio','')::numeric end) else v.precio end;
    if pr < 0 then raise exception 'El precio no puede ser negativo.'; end if;
    if pr is null then falta := true; else suma := suma + pr * cant; end if;
    if v.tipo = 'torta' then tortas := tortas + v.unidades * cant; else bocaditos := bocaditos + v.unidades * cant; end if;
    filas := filas || jsonb_build_object('producto_id', v.producto_id, 'tipo', v.tipo, 'nombre', v.nombre, 'variante', v.variante, 'unidades', v.unidades, 'cantidad', cant,
      'precio', pr, 'sabor', case when cardinality(v.sabores) > 0 then sab end, 'dedicatoria', panaderia.texto(it->>'dedicatoria', 80), 'detalle', panaderia.texto(it->>'detalle', 400));
  end loop;

  -- Un pedido a la vez por día, para que dos clientes no tomen el último cupo
  perform pg_advisory_xact_lock(hashtext('panaderia' || n.id::text || f::text));
  if not (de_panel and coalesce((p->>'forzar')::boolean, false)) then
    motivo := panaderia.revisar_dia(n, f, h, tortas, bocaditos);
    if motivo is not null then raise exception '%', motivo; end if;
  elsif f is null or f < panaderia.hoy() then raise exception 'Elige una fecha de hoy en adelante.';
  end if;
  if not de_panel then
    if (select count(*) from panaderia.pedidos where negocio_id = n.id and celular = cel and estado in ('por_cotizar','por_confirmar')) >= 4 then
      raise exception 'Ya tienes varios pedidos por confirmar. Escríbenos por WhatsApp para continuar.'; end if;
    if (select count(*) from panaderia.pedidos where negocio_id = n.id and origen = 'web' and creado_en > now() - interval '1 hour') >= 40 then
      raise exception 'Estamos recibiendo muchos pedidos. Inténtalo de nuevo en unos minutos.'; end if;
  end if;

  ori := case when de_panel then coalesce(p->>'origen', 'telefono') else 'web' end;
  insert into panaderia.pedidos (negocio_id, codigo, origen, estado, nombre, celular, fecha, hora, nota, total, adelanto, vence_en, creado_por)
  values (n.id, panaderia.nuevo_codigo(n.id), ori, case when falta then 'por_cotizar' else 'por_confirmar' end,
    panaderia.texto(p->>'nombre', 80), nullif(cel,''), f, h, panaderia.texto(p->>'nota', 300),
    case when not falta then suma end, case when not falta then panaderia.calcular_adelanto(suma, n.adelanto_pct) end,
    case when not falta then now() + make_interval(hours => n.horas_para_pagar) end, auth.uid())
  returning * into x;
  insert into panaderia.pedido_items (negocio_id, pedido_id, producto_id, tipo, nombre, variante, unidades, cantidad, precio, sabor, dedicatoria, detalle)
  select n.id, x.id, r.producto_id, r.tipo, r.nombre, r.variante, r.unidades, r.cantidad, r.precio, r.sabor, r.dedicatoria, r.detalle
  from jsonb_array_elements(filas) with ordinality a(e, o),
       jsonb_to_record(a.e) as r(producto_id bigint, tipo text, nombre text, variante text, unidades int, cantidad int, precio numeric, sabor text, dedicatoria text, detalle text)
  order by a.o;
  return x;
end $$;

create or replace function panaderia.pedido_de(n uuid, p jsonb) returns panaderia.pedidos language plpgsql
as $$ declare x panaderia.pedidos; begin
  select * into x from panaderia.pedidos where id = (p->>'pedido')::uuid and negocio_id = n for update;
  if x.id is null then raise exception 'No encontramos ese pedido.'; end if;
  return x;
end $$;

-- ── Web pública ──────────────────────────────────────────────────
create or replace function public.panaderia_web(p jsonb) returns jsonb language plpgsql stable security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.negocio(p); begin
  return jsonb_build_object('hoy', panaderia.hoy(), 'negocio', to_jsonb(n) - 'id' - 'slug' - 'demo' - 'creado_en', 'catalogo', panaderia.catalogo(n.id, false));
end $$;

-- Calendario: qué días puede recoger este pedido y por qué no los demás
create or replace function public.panaderia_dias(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.negocio(p); t int := least(greatest(coalesce((p->>'tortas')::int, 0), 0), 100000); b int := least(greatest(coalesce((p->>'bocaditos')::int, 0), 0), 100000); begin
  perform panaderia.liberar(n.id);
  return (select jsonb_agg(jsonb_build_object('fecha', d::date, 'motivo', panaderia.revisar_dia(n, d::date, null, t, b),
      'horas', case when panaderia.revisar_dia(n, d::date, null, t, b) is null then
        (select jsonb_agg(h) from generate_series(n.abre, n.cierra - 1) h where panaderia.revisar_dia(n, d::date, h, t, b) is null) end) order by d)
    from generate_series(panaderia.hoy()::timestamp, panaderia.hoy() + 34, interval '1 day') d);
end $$;

create or replace function public.panaderia_pedir(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.negocio(p); x panaderia.pedidos; begin
  perform panaderia.liberar(n.id);
  x := panaderia.guardar_pedido(n, p, false);
  return panaderia.vista_cliente(x) || jsonb_build_object('id', x.id);
end $$;

create or replace function panaderia.buscar_cliente(n uuid, p jsonb) returns panaderia.pedidos language plpgsql
as $$ declare x panaderia.pedidos; c text := regexp_replace(coalesce(p->>'celular',''), '\D', '', 'g'); begin
  perform panaderia.liberar(n);
  select * into x from panaderia.pedidos where negocio_id = n and codigo = upper(btrim(p->>'codigo')) and length(c) >= 4 and right(celular, 4) = right(c, 4) for update;
  if x.id is null then raise exception 'No encontramos ese pedido. Revisa el código y los últimos 4 dígitos del celular.'; end if;
  return x;
end $$;

create or replace function public.panaderia_consultar(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.negocio(p); begin
  return panaderia.vista_cliente(panaderia.buscar_cliente(n.id, p));
end $$;

-- El cliente avisa que ya yapeó. No confirma nada: solo detiene el plazo hasta que alguien lo revise.
create or replace function public.panaderia_informar_adelanto(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.negocio(p); x panaderia.pedidos := panaderia.buscar_cliente(n.id, p); op text := regexp_replace(coalesce(p->>'operacion',''), '\D', '', 'g'); begin
  if x.estado <> 'por_confirmar' then raise exception 'Este pedido ya no está esperando un adelanto.'; end if;
  if length(op) not between 4 and 14 then raise exception 'Escribe el número de operación que aparece en tu Yape.'; end if;
  update panaderia.pedidos set operacion = op, vence_en = null, actualizado_en = clock_timestamp() where id = x.id returning * into x;
  return panaderia.vista_cliente(x);
end $$;

-- ¿Se puede subir este archivo? Solo la foto de un ítem que existe, de un pedido recién hecho, una vez.
create or replace function public.panaderia_puede_subir(ruta text) returns boolean language sql stable security definer set search_path = pg_catalog, pg_temp
as $$ select ruta ~ '^[0-9a-f-]{36}/[0-9]{1,18}\.jpg$' and exists (
  select 1 from panaderia.pedido_items i join panaderia.pedidos x on x.id = i.pedido_id
  where x.id::text = split_part(ruta, '/', 1) and i.id::text = split_part(split_part(ruta, '/', 2), '.', 1) and i.foto is null and x.creado_en > now() - interval '30 minutes') $$;

create or replace function public.panaderia_ve_foto(ruta text) returns boolean language sql stable security definer set search_path = pg_catalog, pg_temp
as $$ select exists (select 1 from panaderia.pedidos x join panaderia.personal m on m.negocio_id = x.negocio_id and m.usuario_id = auth.uid()
  where x.id::text = split_part(ruta, '/', 1)) $$;

create or replace function public.panaderia_foto(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.negocio(p); r text := p->>'ruta'; begin
  if n.demo and r like 'data:image/jpeg;base64,%' and length(r) < 1500000 then null;
  elsif r is distinct from format('%s/%s.jpg', p->>'pedido', p->>'item') or not public.panaderia_puede_subir(r) then raise exception 'No se pudo guardar la foto.';
  end if;
  update panaderia.pedido_items set foto = r where id = (p->>'item')::bigint and pedido_id = (p->>'pedido')::uuid and negocio_id = n.id and foto is null;
  update panaderia.pedidos set actualizado_en = clock_timestamp() where id = (p->>'pedido')::uuid and negocio_id = n.id;
  return '{}';
end $$;

-- ── Panel (solo personal) ────────────────────────────────────────
-- Consulta mínima cada pocos segundos: el panel solo descarga todo cuando algo cambió
create or replace function public.panaderia_pulso(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p); begin
  perform panaderia.liberar(n.id);
  return (select jsonb_build_object('v', coalesce(extract(epoch from max(actualizado_en)), 0), 'n', count(*)) from panaderia.pedidos where negocio_id = n.id);
end $$;

create or replace function public.panaderia_datos(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p); h date := panaderia.hoy(); begin
  perform panaderia.liberar(n.id);
  return jsonb_build_object('hoy', h, 'rol', panaderia.rol_en(n.id), 'negocio', to_jsonb(n) - 'id' - 'creado_en', 'catalogo', panaderia.catalogo(n.id, true),
    'pedidos', (select coalesce(jsonb_agg(panaderia.vista_panel(x) order by x.fecha, x.hora, x.creado_en), '[]') from panaderia.pedidos x
      where x.negocio_id = n.id and (x.estado not in ('entregado','cancelado') or x.actualizado_en > now() - interval '7 days')),
    'dias', (select coalesce(jsonb_agg(to_jsonb(d) - 'negocio_id' order by d.fecha), '[]') from panaderia.dias_especiales d where d.negocio_id = n.id and d.fecha >= h));
end $$;

create or replace function public.panaderia_crear(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p); x panaderia.pedidos; m numeric := coalesce(nullif(p->>'pago','')::numeric, 0); begin
  x := panaderia.guardar_pedido(n, p, true);
  if x.estado = 'por_confirmar' and m > 0 then
    if m > x.total then raise exception 'El adelanto es mayor que el total (S/ %).', x.total; end if;
    insert into panaderia.pagos (negocio_id, pedido_id, monto, medio, registrado_por) values (n.id, x.id, m, coalesce(p->>'medio','efectivo'), auth.uid());
  end if;
  if x.estado = 'por_confirmar' and (m > 0 or coalesce((p->>'confirmar')::boolean, false)) then
    update panaderia.pedidos set estado = 'confirmado', confirmado_en = now(), vence_en = null, actualizado_en = clock_timestamp() where id = x.id returning * into x;
  end if;
  return panaderia.vista_panel(x);
end $$;

create or replace function public.panaderia_cotizar(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p); x panaderia.pedidos := panaderia.pedido_de(n.id, p); t numeric; begin
  if x.estado not in ('por_cotizar','por_confirmar') or panaderia.pagado(x.id) > 0 then raise exception 'El precio de este pedido ya no se puede cambiar.'; end if;
  update panaderia.pedido_items i set precio = e.value::numeric from jsonb_each_text(coalesce(p->'precios','{}')) e where i.id = e.key::bigint and i.pedido_id = x.id and e.value <> '';
  if exists (select 1 from panaderia.pedido_items where pedido_id = x.id and (precio is null or precio <= 0)) then raise exception 'Pon el precio de cada producto.'; end if;
  select sum(precio * cantidad) into t from panaderia.pedido_items where pedido_id = x.id;
  update panaderia.pedidos set total = t, adelanto = panaderia.calcular_adelanto(t, n.adelanto_pct), estado = 'por_confirmar',
    vence_en = case when operacion is null then now() + make_interval(hours => n.horas_para_pagar) end, actualizado_en = clock_timestamp() where id = x.id returning * into x;
  return panaderia.vista_panel(x);
end $$;

-- Registrar un pago. Si el pedido esperaba el adelanto, queda confirmado: lo decide la persona que vio el dinero.
create or replace function public.panaderia_cobrar(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p); x panaderia.pedidos := panaderia.pedido_de(n.id, p); m numeric := round((p->>'monto')::numeric, 2); s numeric; begin
  if x.estado = 'por_cotizar' then raise exception 'Primero pon el precio del pedido.'; end if;
  if x.estado = 'cancelado' then raise exception 'Este pedido está cancelado. Recupéralo antes de cobrar.'; end if;
  s := x.total - panaderia.pagado(x.id);
  if m is null or m <= 0 then raise exception 'Escribe cuánto pagó.'; end if;
  if m > s then raise exception 'El monto es mayor que el saldo (S/ %).', s; end if;
  insert into panaderia.pagos (negocio_id, pedido_id, monto, medio, operacion, registrado_por)
  values (n.id, x.id, m, coalesce(p->>'medio','yape'), coalesce(panaderia.texto(p->>'operacion', 30), case when x.estado = 'por_confirmar' and coalesce(p->>'medio','yape') = 'yape' then x.operacion end), auth.uid());
  update panaderia.pedidos set estado = case when estado = 'por_confirmar' then 'confirmado' else estado end, confirmado_en = coalesce(confirmado_en, now()), vence_en = null, actualizado_en = clock_timestamp()
    where id = x.id returning * into x;
  return panaderia.vista_panel(x);
end $$;

create or replace function public.panaderia_avanzar(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p); x panaderia.pedidos := panaderia.pedido_de(n.id, p); a text := p->>'estado'; s numeric; begin
  if not (x.estado || '>' || coalesce(a,'')) = any (array['por_confirmar>confirmado','confirmado>preparando','preparando>listo','listo>entregado',
      'preparando>confirmado','listo>preparando','entregado>listo','cancelado>por_confirmar']) then
    raise exception 'El pedido cambió mientras lo mirabas. Revisa su estado.'; end if;
  s := x.total - panaderia.pagado(x.id);
  if a = 'entregado' and s > 0 then raise exception 'Falta cobrar S/ % antes de entregar.', s; end if;
  if x.estado = 'cancelado' then
    if x.total is null then a := 'por_cotizar'; elsif panaderia.pagado(x.id) > 0 then a := 'confirmado'; end if;
    if x.fecha < panaderia.hoy() then raise exception 'La fecha de recojo ya pasó. Crea un pedido nuevo.'; end if;
  end if;
  update panaderia.pedidos set estado = a, motivo = null,
    vence_en = case when a = 'por_confirmar' and operacion is null then now() + make_interval(hours => n.horas_para_pagar) end,
    confirmado_en = case when a = 'confirmado' then coalesce(confirmado_en, now()) else confirmado_en end,
    preparando_en = case when a = 'preparando' then coalesce(preparando_en, now()) when a = 'confirmado' then null else preparando_en end,
    listo_en = case when a = 'listo' then coalesce(listo_en, now()) when a in ('confirmado','preparando') then null else listo_en end,
    entregado_en = case when a = 'entregado' then now() end, actualizado_en = clock_timestamp()
    where id = x.id returning * into x;
  return panaderia.vista_panel(x);
end $$;

create or replace function public.panaderia_cancelar(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p); x panaderia.pedidos := panaderia.pedido_de(n.id, p); begin
  if x.estado in ('entregado','cancelado') then raise exception 'Este pedido ya no se puede cancelar.'; end if;
  update panaderia.pedidos set estado = 'cancelado', vence_en = null, motivo = coalesce(panaderia.texto(p->>'motivo', 200), 'Cancelado por la panadería'), actualizado_en = clock_timestamp() where id = x.id returning * into x;
  return panaderia.vista_panel(x);
end $$;

-- Catálogo: mostrar u ocultar un producto y cambiar sus precios
create or replace function public.panaderia_producto(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p, true); i bigint := (p->>'id')::bigint; begin
  if not exists (select 1 from panaderia.productos where id = i and negocio_id = n.id) then raise exception 'No encontramos ese producto.'; end if;
  if p ? 'activo' then update panaderia.productos set activo = (p->>'activo')::boolean where id = i; end if;
  if exists (select 1 from jsonb_each_text(coalesce(p->'precios','{}')) e where e.value = '' or e.value::numeric <= 0 or e.value::numeric > 100000) then raise exception 'Revisa los precios: deben ser mayores que cero.'; end if;
  update panaderia.variantes v set precio = round(e.value::numeric, 2) from jsonb_each_text(coalesce(p->'precios','{}')) e where v.id = e.key::bigint and v.producto_id = i;
  return '{}';
end $$;

create or replace function public.panaderia_ajustes(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p, true); w text := regexp_replace(coalesce(p->>'whatsapp',''), '\D', '', 'g'); y text := regexp_replace(coalesce(p->>'yape_numero',''), '\D', '', 'g'); begin
  if length(w) = 11 and left(w,2) = '51' then w := substr(w,3); end if;
  if (w <> '' and w !~ '^9\d{8}$') or (y <> '' and y !~ '^9\d{8}$') then raise exception 'Los celulares deben tener 9 dígitos y empezar con 9.'; end if;
  if (p->>'cierra')::int <= (p->>'abre')::int then raise exception 'La hora de cierre debe ser después de la de apertura.'; end if;
  update panaderia.negocios set direccion = panaderia.texto(p->>'direccion', 160), whatsapp = nullif(w,''), yape_numero = nullif(y,''), yape_titular = panaderia.texto(p->>'yape_titular', 80),
    adelanto_pct = (p->>'adelanto_pct')::int, horas_tortas = (p->>'horas_tortas')::int, horas_bocaditos = (p->>'horas_bocaditos')::int, tope_tortas = (p->>'tope_tortas')::int,
    tope_bocaditos = (p->>'tope_bocaditos')::int, horas_para_pagar = (p->>'horas_para_pagar')::int, abre = (p->>'abre')::int, cierra = (p->>'cierra')::int where id = n.id;
  return '{}';
end $$;

create or replace function public.panaderia_dia(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$ declare n panaderia.negocios := panaderia.exigir(p, true); f date := (p->>'fecha')::date; begin
  if f is null or f < panaderia.hoy() then raise exception 'Elige una fecha de hoy en adelante.'; end if;
  if coalesce((p->>'quitar')::boolean, false) then delete from panaderia.dias_especiales where negocio_id = n.id and fecha = f;
  else
    insert into panaderia.dias_especiales (negocio_id, fecha, cerrado, tope_tortas, tope_bocaditos, motivo)
    values (n.id, f, coalesce((p->>'cerrado')::boolean, false), nullif(p->>'tope_tortas','')::int, nullif(p->>'tope_bocaditos','')::int, panaderia.texto(p->>'motivo', 100))
    on conflict (negocio_id, fecha) do update set cerrado = excluded.cerrado, tope_tortas = excluded.tope_tortas, tope_bocaditos = excluded.tope_bocaditos, motivo = excluded.motivo;
  end if;
  return '{}';
end $$;

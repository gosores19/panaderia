-- ═══════════════════════════════════════════════════════════════
-- SOLO para la demostración del navegador (/demo). NO ejecutar en Supabase.
-- Abre el panel sin cuenta y carga pedidos inventados alrededor de hoy.
-- ═══════════════════════════════════════════════════════════════
update panaderia.negocios set demo = true, direccion = 'Dirección por confirmar' where slug = 'adrianito';

create or replace function panaderia.v(c text, orden int) returns bigint language sql stable
as $$ select v.id from panaderia.variantes v join panaderia.productos p on p.id = v.producto_id where p.clave = c and v.orden = $2 $$;

create or replace function panaderia.sembrar() returns void language plpgsql as $$
declare h date := panaderia.hoy(); r record; j jsonb; k int := 0; begin
  delete from panaderia.pedidos; delete from panaderia.dias_especiales;
  for r in select * from (values
    -- nombre, días desde hoy, hora, origen, items, pago, medio, estado final, operación
    ('Rosa Quispe', 0, 11, 'whatsapp', jsonb_build_array(jsonb_build_object('variante',panaderia.v('torta-chocolate',2),'cantidad',1,'dedicatoria','Feliz cumple, Mateo')), 38, 'yape', 'listo', null),
    ('Luis Huamán', 0, 16, 'tienda', jsonb_build_array(jsonb_build_object('variante',panaderia.v('empanaditas',2),'cantidad',1),jsonb_build_object('variante',panaderia.v('alfajores',1),'cantidad',1)), 105, 'efectivo', 'preparando', null),
    ('Carmen Poma', 0, 18, 'telefono', jsonb_build_array(jsonb_build_object('variante',panaderia.v('brownie-dedicatoria',1),'cantidad',2,'dedicatoria','Gracias por todo, profe')), 35, 'yape', 'preparando', null),
    ('Jorge Ñaupari', 1, 10, 'web', jsonb_build_array(jsonb_build_object('variante',panaderia.v('selva-negra',3),'cantidad',1,'dedicatoria','Felices 50 años, papá')), 65, 'yape', 'confirmado', null),
    ('Milagros Rojas', 1, 12, 'web', jsonb_build_array(jsonb_build_object('variante',panaderia.v('tres-leches',2),'cantidad',2,'sabor','Clásica','dedicatoria','Bienvenida, Luciana')), 85, 'yape', 'confirmado', null),
    ('Edwin Cárdenas', 1, 15, 'tienda', jsonb_build_array(jsonb_build_object('variante',panaderia.v('tequenos',1),'cantidad',2),jsonb_build_object('variante',panaderia.v('triples',2),'cantidad',1)), 146, 'efectivo', 'confirmado', null),
    ('Yesenia Taipe', 2, 11, 'web', jsonb_build_array(jsonb_build_object('variante',panaderia.v('galletas-mermelada',2),'cantidad',1),jsonb_build_object('variante',panaderia.v('trufas',2),'cantidad',1)), 0, 'yape', 'por_confirmar', '04817263'),
    ('Percy Inga', 3, 17, 'web', jsonb_build_array(jsonb_build_object('variante',panaderia.v('torta-frutas',1),'cantidad',1,'dedicatoria','Te queremos, mamá Julia')), 0, 'yape', 'por_confirmar', null),
    ('Diana Mucha', 5, 16, 'web', jsonb_build_array(jsonb_build_object('variante',panaderia.v('torta-personalizada',2),'cantidad',1,'sabor','Vainilla','dedicatoria','Valentina, 5 años','detalle','Dos pisos en tonos lilas, con mariposas y su nombre en letras doradas.')), 0, 'yape', 'por_cotizar', null)
  ) t(nombre, dias, hora, origen, items, pago, medio, estado, operacion) loop
    k := k + 1;
    j := public.panaderia_crear(jsonb_build_object('negocio','adrianito','nombre',r.nombre,'celular',(900000000 + k)::text,'fecha',h + r.dias,'hora',r.hora,'origen',r.origen,'items',r.items,'pago',r.pago,'medio',r.medio,'forzar',true));
    update panaderia.pedidos set estado = r.estado, operacion = r.operacion, vence_en = case when r.estado = 'por_confirmar' and r.operacion is null then now() + interval '7 hours' end,
      preparando_en = case when r.estado in ('preparando','listo') then now() end, listo_en = case when r.estado = 'listo' then now() end, creado_en = now() - interval '5 hours' where id = (j->>'id')::uuid;
  end loop;
end $$;

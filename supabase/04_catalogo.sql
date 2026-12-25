-- ═══════════════════════════════════════════════════════════════
-- DaleTec Panadería · 4 de 4 · Adrianito: negocio y catálogo
-- OJO: precios, tamaños, sabores y horario son DE EJEMPLO hasta que
-- el dueño los confirme. WhatsApp, Yape y dirección van vacíos.
-- ═══════════════════════════════════════════════════════════════
insert into panaderia.negocios (slug, nombre, ciudad) values ('adrianito', 'Panadería Pastelería Adrianito', 'Huancayo');

do $$ declare n uuid; c bigint; pid bigint; r record; begin
  select id into n from panaderia.negocios where slug = 'adrianito';

  insert into panaderia.categorias (negocio_id, nombre, tipo, orden, descripcion) values (n, 'Tortas', 'torta', 1, 'Elige el tamaño y escribe la dedicatoria.') returning id into c;
  for r in select * from (values
    (1,'torta-personalizada','Torta personalizada','Cuéntanos tu idea y sube una foto de referencia. Te pasamos el precio antes de que pagues.',array['Chocolate','Vainilla','Zanahoria'],true,null::numeric,null::numeric,null::numeric),
    (2,'torta-chocolate','Torta de chocolate','Bizcocho de chocolate con relleno y cobertura de fudge.',array[]::text[],false,45,75,105),
    (3,'tres-leches','Torta tres leches','Bizcocho remojado en tres leches con crema batida.',array['Clásica','Chocolate'],false,50,85,120),
    (4,'torta-frutas','Torta de vainilla con frutas','Bizcocho de vainilla, crema chantillí y fruta de estación.',array[]::text[],false,50,85,120),
    (5,'selva-negra','Selva negra','Chocolate, crema y guindas.',array[]::text[],false,55,90,130)
  ) t(o,clave,nombre,des,sab,cot,p1,p2,p3) loop
    insert into panaderia.productos (negocio_id,categoria_id,clave,nombre,descripcion,sabores,a_cotizar,orden) values (n,c,r.clave,r.nombre,r.des,r.sab,r.cot,r.o) returning id into pid;
    insert into panaderia.variantes (negocio_id,producto_id,nombre,precio,orden) values (n,pid,'10 porciones',r.p1,1),(n,pid,'20 porciones',r.p2,2),(n,pid,'30 porciones',r.p3,3);
  end loop;
  insert into panaderia.productos (negocio_id,categoria_id,clave,nombre,descripcion,orden) values (n,c,'brownie-dedicatoria','Brownie decorado en caja','Ocho porciones con grageas y confites, y tu mensaje escrito a mano en la tapa.',6) returning id into pid;
  insert into panaderia.variantes (negocio_id,producto_id,nombre,precio,orden) values (n,pid,'8 porciones',35,1);

  for r in select * from (values
    (2,'Bocaditos dulces','Para mesas de cumpleaños, bautizos y reuniones.',1,'alfajores','Alfajorcitos','Rellenos de manjar blanco.',30,55),
    (2,'Bocaditos dulces','',2,'galletas-mermelada','Galletas rellenas de mermelada','Con ventanita de corazón y azúcar en polvo.',32,60),
    (2,'Bocaditos dulces','',3,'galletas-chocolate-mani','Galletas con chocolate y maní','Bañadas a la mitad y rellenas de manjar.',35,65),
    (2,'Bocaditos dulces','',4,'brownies','Brownies en cuadraditos','De chocolate con nueces.',35,65),
    (2,'Bocaditos dulces','',5,'tartaletas','Tartaletas de fruta','Masa dulce, crema pastelera y fruta.',38,70),
    (2,'Bocaditos dulces','',6,'trufas','Trufas y coquitos','Surtido en pirotines.',32,60),
    (3,'Bocaditos salados','Listos para servir el mismo día.',1,'empanaditas','Empanaditas de carne','Horneadas, tamaño bocadito.',40,75),
    (3,'Bocaditos salados','',2,'enrolladitos','Enrolladitos de hot dog','En masa de hojaldre.',35,65),
    (3,'Bocaditos salados','',3,'triples','Mini triples','Cortados en triángulo.',38,70),
    (3,'Bocaditos salados','',4,'petipanes','Petipanes con pollo','Pan de yema pequeño con pollo deshilachado.',42,80),
    (3,'Bocaditos salados','',5,'tequenos','Tequeños de queso','Fritos y crocantes.',38,70)
  ) t(co,cat,cdes,o,clave,nombre,des,p50,p100) loop
    select id into c from panaderia.categorias where negocio_id = n and nombre = r.cat;
    if c is null then insert into panaderia.categorias (negocio_id,nombre,tipo,orden,descripcion) values (n,r.cat,'bocadito',r.co,r.cdes) returning id into c; end if;
    insert into panaderia.productos (negocio_id,categoria_id,clave,nombre,descripcion,orden) values (n,c,r.clave,r.nombre,r.des,r.o) returning id into pid;
    insert into panaderia.variantes (negocio_id,producto_id,nombre,unidades,precio,orden) values (n,pid,'Medio ciento',50,r.p50,1),(n,pid,'Ciento',100,r.p100,2);
  end loop;

  insert into panaderia.categorias (negocio_id, nombre, tipo, orden, descripcion) values (n, 'Panes del día', 'vitrina', 4, 'Salen del horno todos los días. Se compran en la tienda, sin encargo.') returning id into c;
  insert into panaderia.productos (negocio_id,categoria_id,clave,nombre,orden) values
    (n,c,'pan-frances','Pan francés',1),(n,c,'pan-yema','Pan de yema',2),(n,c,'pan-integral','Pan integral',3),(n,c,'pan-serrano','Pan serrano',4),(n,c,'bizcochos','Bizcochos',5),(n,c,'empanadas','Empanadas',6);
end $$;

-- ═══════════════════════════════════════════════════════════════
-- DaleTec Panadería · 1 de 4 · Tablas
-- Todo vive en su propio esquema "panaderia". No se relaciona con
-- canchas, Fresset ni hotel. Lo único compartido es auth.users,
-- la lista de cuentas que trae Supabase (para el personal).
-- ═══════════════════════════════════════════════════════════════
create schema if not exists panaderia;

-- Una fila por panadería: el mismo sistema sirve para varias
create table panaderia.negocios (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nombre text not null,
  ciudad text, direccion text,
  whatsapp text, yape_numero text, yape_titular text,       -- vacío = "por configurar"
  adelanto_pct int not null default 50 check (adelanto_pct between 0 and 100),
  horas_tortas int not null default 48 check (horas_tortas between 0 and 720),
  horas_bocaditos int not null default 24 check (horas_bocaditos between 0 and 720),
  tope_tortas int not null default 5 check (tope_tortas >= 0),
  tope_bocaditos int not null default 500 check (tope_bocaditos >= 0),
  horas_para_pagar int not null default 12 check (horas_para_pagar between 1 and 240),
  abre int not null default 8 check (abre between 0 and 23),
  cierra int not null default 20 check (cierra between 1 and 24),
  muestra boolean not null default true,                    -- true: la web avisa que es una demostración
  demo boolean not null default false,                      -- true SOLO en la demo del navegador: panel sin cuenta
  creado_en timestamptz not null default now(),
  check (cierra > abre)
);

create table panaderia.personal (
  negocio_id uuid not null references panaderia.negocios(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  nombre text,
  rol text not null default 'personal' check (rol in ('dueno','personal')),
  primary key (negocio_id, usuario_id)
);

-- tipo: qué reglas aplica. 'vitrina' se muestra pero no se pide en línea (pan del día)
create table panaderia.categorias (
  id bigint generated always as identity primary key,
  negocio_id uuid not null references panaderia.negocios(id) on delete cascade,
  nombre text not null, descripcion text,
  tipo text not null check (tipo in ('torta','bocadito','vitrina')),
  orden int not null default 0
);

create table panaderia.productos (
  id bigint generated always as identity primary key,
  negocio_id uuid not null references panaderia.negocios(id) on delete cascade,
  categoria_id bigint not null references panaderia.categorias(id) on delete cascade,
  clave text not null,                                      -- también es el nombre de su foto: public/fotos/<clave>.jpg
  nombre text not null, descripcion text,
  sabores text[] not null default '{}',
  a_cotizar boolean not null default false,                 -- la panadería pone el precio después
  orden int not null default 0, activo boolean not null default true,
  unique (negocio_id, clave)
);

-- Tamaños: "10 porciones", "Ciento"... unidades sirve para el tope diario y la producción
create table panaderia.variantes (
  id bigint generated always as identity primary key,
  negocio_id uuid not null references panaderia.negocios(id) on delete cascade,
  producto_id bigint not null references panaderia.productos(id) on delete cascade,
  nombre text not null,
  unidades int not null default 1 check (unidades > 0),
  precio numeric(10,2) check (precio >= 0),
  orden int not null default 0, activo boolean not null default true
);

create table panaderia.pedidos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references panaderia.negocios(id) on delete cascade,
  codigo text not null,
  origen text not null default 'web' check (origen in ('web','whatsapp','telefono','tienda')),
  estado text not null check (estado in ('por_cotizar','por_confirmar','confirmado','preparando','listo','entregado','cancelado')),
  nombre text not null, celular text,
  fecha date not null, hora int not null check (hora between 0 and 23),
  nota text,
  total numeric(10,2), adelanto numeric(10,2),              -- vacíos mientras esté por cotizar
  operacion text,                                           -- número de Yape que informa el cliente (NO confirma el pago)
  vence_en timestamptz, motivo text,
  creado_por uuid,
  creado_en timestamptz not null default now(),
  confirmado_en timestamptz, preparando_en timestamptz, listo_en timestamptz, entregado_en timestamptz,
  actualizado_en timestamptz not null default clock_timestamp(),
  unique (negocio_id, codigo)
);
create index pedidos_por_fecha on panaderia.pedidos (negocio_id, fecha);
create index pedidos_por_estado on panaderia.pedidos (negocio_id, estado);

create table panaderia.pedido_items (
  id bigint generated always as identity primary key,
  negocio_id uuid not null references panaderia.negocios(id) on delete cascade,
  pedido_id uuid not null references panaderia.pedidos(id) on delete cascade,
  producto_id bigint references panaderia.productos(id) on delete set null,
  -- copia de lo pedido: si mañana cambia el catálogo, el pedido no cambia
  tipo text not null, nombre text not null, variante text not null,
  unidades int not null, cantidad int not null check (cantidad > 0),
  precio numeric(10,2),
  sabor text, dedicatoria text, detalle text,
  foto text
);
create index items_por_pedido on panaderia.pedido_items (pedido_id);

create table panaderia.pagos (
  id bigint generated always as identity primary key,
  negocio_id uuid not null references panaderia.negocios(id) on delete cascade,
  pedido_id uuid not null references panaderia.pedidos(id) on delete cascade,
  monto numeric(10,2) not null check (monto > 0),
  medio text not null check (medio in ('yape','efectivo','otro')),
  operacion text, registrado_por uuid,
  creado_en timestamptz not null default now()
);
create index pagos_por_pedido on panaderia.pagos (pedido_id);

-- Días cerrados o con otro tope (feriados, eventos grandes)
create table panaderia.dias_especiales (
  negocio_id uuid not null references panaderia.negocios(id) on delete cascade,
  fecha date not null,
  cerrado boolean not null default false,
  tope_tortas int check (tope_tortas >= 0), tope_bocaditos int check (tope_bocaditos >= 0),
  motivo text,
  primary key (negocio_id, fecha)
);

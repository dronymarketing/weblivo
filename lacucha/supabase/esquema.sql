-- ============================================================
-- LA CUCHA — Base de datos (Supabase / Postgres)
--
-- Se pega UNA vez en Supabase → SQL Editor → Run. Se puede volver a correr
-- sin romper nada. Arranca vacía: sin productos, sin ventas, sin usuarios.
--
-- Cómo queda protegida:
--  · Todas las tablas tienen RLS y NINGUNA política: desde el navegador no se
--    lee ni se escribe ninguna tabla directamente.
--  · Todo pasa por funciones del servidor que controlan el rol, calculan los
--    precios y los saldos y anotan en la auditoría. Desde el navegador no se
--    puede inventar un precio ni marcar algo como pagado.
--  · La primera cuenta que se crea es la de administración. Las demás quedan
--    «sin acceso» hasta que administración las aprueba y les da un rol.
--  · Roles: admin (control total) y caja (cobra y maneja su turno).
--  · Cada acción importante queda en `auditoria`, escrita por el servidor.
--  · El público de la tienda entra sin cuenta y solo puede ver productos, hacer un
--    pedido y seguir el suyo con el número y el celular.
--  · Montos en CENTAVOS (enteros). Cantidades por peso en kg (3 decimales).
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- Tablas ----------

create table if not exists public.perfiles (
  id      uuid primary key references auth.users (id) on delete cascade,
  nombre  text not null default '' check (char_length(nombre) <= 80),
  email   text not null default '',
  rol     text not null default 'caja' check (rol in ('admin', 'caja')),
  activo  boolean not null default false,
  creado  timestamptz not null default now()
);

create table if not exists public.negocio (
  id        int primary key default 1 check (id = 1),
  nombre    text not null default 'La Cucha',
  rubro     text not null default 'Pet shop',
  direccion text not null default '',
  telefono  text not null default '',
  rut       text not null default '',
  regimen   text not null default 'monotributo' check (regimen in ('monotributo', 'iva')),
  pie       text not null default '¡Gracias por tu compra!',
  medios    jsonb not null default '{"efectivo":true,"debito":true,"credito":true,"qr":false}',
  balanza   jsonb not null default '{"prefijo":"20","modo":"peso"}'
);
alter table public.negocio add column if not exists barrio    text not null default '';
alter table public.negocio add column if not exists horario   text not null default '';
alter table public.negocio add column if not exists whatsapp  text not null default '';
alter table public.negocio add column if not exists instagram text not null default '';
alter table public.negocio add column if not exists mapa      text not null default '';
alter table public.negocio add column if not exists lat       double precision not null default -34.8557895;
alter table public.negocio add column if not exists lng       double precision not null default -56.0004586;
insert into public.negocio (id, direccion, barrio, mapa) values (1, 'Avenida del Parque 502', 'Parque Carrasco, Ciudad de la Costa',   -- PENDIENTE: confirmar
  'https://www.google.com/maps/place/La+Cucha+Pet+shop/@-34.8614642,-55.9972422,14.38z/data=!4m6!3m5!1s0x959f88f241177dff:0xca214c76315f90a!8m2!3d-34.8557895!4d-56.0004586!16s%2Fg%2F11g8nwjjs7')
on conflict (id) do nothing;

create table if not exists public.categorias (
  nombre text primary key check (char_length(nombre) between 2 and 40),
  orden  int not null default 0
);

create table if not exists public.proveedores (
  id       uuid primary key default gen_random_uuid(),
  nombre   text not null check (char_length(nombre) between 2 and 80),
  contacto text not null default '',
  telefono text not null default '',
  email    text not null default '',
  rubro    text not null default '',
  activo   boolean not null default true
);

create table if not exists public.productos (
  id      uuid primary key default gen_random_uuid(),
  codigo  text not null default '' check (codigo = '' or codigo ~ '^[0-9]{8,14}$'),
  plu     text not null default '' check (plu = '' or plu ~ '^[0-9]{5}$'),
  nombre  text not null check (char_length(nombre) between 2 and 28),
  cat     text not null references public.categorias (nombre) on update cascade,
  unidad  text not null default 'u' check (unidad in ('u', 'kg')),
  costo   int  not null default 0 check (costo >= 0),
  precio  int  not null check (precio > 0),
  iva     int  not null default 22 check (iva in (0, 10, 22)),
  minimo  numeric(12, 3) not null default 0 check (minimo >= 0),
  prov    uuid references public.proveedores (id) on delete set null,
  activo  boolean not null default true,
  stock   numeric(12, 3) not null default 0,
  foto    text not null default ''
);
-- Tienda web: precio de oferta (0 = sin oferta), para qué mascota es y si va primero
alter table public.productos add column if not exists oferta    int not null default 0 check (oferta >= 0);
alter table public.productos add column if not exists mascota   text not null default '' check (mascota in ('', 'perro', 'gato', 'otras'));
alter table public.productos add column if not exists destacado boolean not null default false;
create unique index if not exists productos_codigo on public.productos (codigo) where codigo <> '';
create unique index if not exists productos_plu    on public.productos (plu)    where plu <> '';

create sequence if not exists public.compra_numero start 1;
create table if not exists public.compras (
  id          uuid primary key default gen_random_uuid(),
  num         int not null unique default nextval('public.compra_numero'),
  ts          timestamptz not null default now(),
  prov        uuid not null references public.proveedores (id),
  total       int not null default 0,
  recibida    boolean not null default false,
  recibida_ts timestamptz,
  pagada      boolean not null default false,
  nota        text not null default ''
);
create table if not exists public.compra_items (
  compra   uuid not null references public.compras (id) on delete cascade,
  producto uuid not null references public.productos (id),
  nombre   text not null,
  cant     numeric(12, 3) not null check (cant > 0),
  costo    int not null check (costo >= 0)
);
create index if not exists compra_items_compra on public.compra_items (compra);

create table if not exists public.caja_turnos (
  id        uuid primary key default gen_random_uuid(),
  apertura  timestamptz not null default now(),
  base      int not null check (base between 0 and 100000000),
  turno     text not null check (turno in ('mañana', 'tarde')),
  abrio_id  uuid not null,
  abrio     text not null,
  cierre    timestamptz,
  esperado  int,
  contado   int,
  cerro_id  uuid,
  cerro     text
);
-- Una sola caja abierta a la vez
create unique index if not exists una_caja_abierta on public.caja_turnos ((true)) where cierre is null;

create table if not exists public.caja_movimientos (
  id       uuid primary key default gen_random_uuid(),
  turno    uuid not null references public.caja_turnos (id) on delete cascade,
  ts       timestamptz not null default now(),
  concepto text not null check (char_length(concepto) between 2 and 120),
  monto    int not null,
  usuario  text not null
);

create sequence if not exists public.venta_numero start 1;
create table if not exists public.ventas (
  id          uuid primary key,                       -- lo genera la caja: reenviar no duplica
  num         int not null unique,
  ts          timestamptz not null default now(),
  turno       uuid references public.caja_turnos (id),  -- los pedidos de la web no pasan por el turno de caja
  cajero_id   uuid,
  cajero      text not null,
  total       int not null check (total > 0),
  recibido    int not null default 0,
  vuelto      int not null default 0,
  estado      text not null default 'ok' check (estado in ('ok', 'anulada')),
  anulada_por text,
  motivo      text,
  actualizado timestamptz not null default now(),
  web         int unique,                             -- número del pedido, si vino de la tienda
  envio       int not null default 0,
  check (web is not null or (turno is not null and cajero_id is not null))
);
create index if not exists ventas_ts on public.ventas (ts);
create index if not exists ventas_actualizado on public.ventas (actualizado);
create index if not exists ventas_turno on public.ventas (turno);

create table if not exists public.venta_items (
  venta    uuid not null references public.ventas (id) on delete cascade,
  producto uuid not null references public.productos (id),
  nombre   text not null,
  cant     numeric(12, 3) not null check (cant > 0),
  precio   int not null,
  subtotal int not null,
  iva      int not null,
  costo    int not null default 0
);
create index if not exists venta_items_venta on public.venta_items (venta);

create table if not exists public.venta_pagos (
  venta uuid not null references public.ventas (id) on delete cascade,
  medio text not null check (medio in ('efectivo', 'debito', 'credito', 'qr', 'web')),
  monto int not null check (monto > 0)
);
create index if not exists venta_pagos_venta on public.venta_pagos (venta);

create table if not exists public.stock_movimientos (
  id       uuid primary key default gen_random_uuid(),
  ts       timestamptz not null default now(),
  producto uuid not null references public.productos (id),
  nombre   text not null,
  cant     numeric(12, 3) not null,
  tipo     text not null check (tipo in ('venta', 'compra', 'ajuste', 'anulacion')),
  ref      text not null default '',
  usuario  text not null
);
create index if not exists stock_mov_ts on public.stock_movimientos (ts desc);

create table if not exists public.asistencias (
  id         uuid primary key default gen_random_uuid(),
  usuario_id uuid not null,
  nombre     text not null,
  entrada    timestamptz not null default now(),
  salida     timestamptz
);
create index if not exists asistencias_usuario on public.asistencias (usuario_id, entrada desc);

create table if not exists public.auditoria (
  id      bigserial primary key,
  ts      timestamptz not null default now(),
  usuario text not null,
  accion  text not null check (char_length(accion) <= 300)
);
create index if not exists auditoria_ts on public.auditoria (ts desc);

-- Códigos de barras que se escanearon en la caja y todavía no están cargados como producto.
-- Administración los ve en una lista y los carga; al cargar el producto, el código sale de la lista.
create table if not exists public.codigos_sin_cargar (
  codigo  text primary key check (codigo ~ '^[0-9]{8,14}$'),
  veces   int not null default 1 check (veces > 0),
  primera timestamptz not null default now(),
  ultima  timestamptz not null default now(),
  por     text not null default ''
);

-- Personas que compran fiado (a cuenta). El saldo sale de sus ventas fiadas menos lo que fueron pagando.
-- límite en pesos: 0 = sin límite (no se avisa).
create table if not exists public.deudores (
  id       uuid primary key default gen_random_uuid(),
  nombre   text not null check (char_length(nombre) between 2 and 60),
  telefono text not null default '' check (char_length(telefono) <= 30),
  limite   int not null default 0 check (limite >= 0),
  activo   boolean not null default true,
  creado   timestamptz not null default now()
);
alter table public.ventas add column if not exists deudor_id uuid references public.deudores (id);
create index if not exists ventas_deudor on public.ventas (deudor_id) where deudor_id is not null;

-- Pagos de deudas: entran en la caja del turno en que se cobran
create table if not exists public.deudor_pagos (
  id      uuid primary key,                       -- lo genera la caja: reenviar no duplica
  deudor  uuid not null references public.deudores (id),
  turno   uuid not null references public.caja_turnos (id),
  ts      timestamptz not null default now(),
  monto   int not null check (monto > 0),
  medio   text not null check (medio in ('efectivo', 'debito', 'credito', 'qr')),
  usuario text not null
);
create index if not exists deudor_pagos_deudor on public.deudor_pagos (deudor, ts desc);

-- Mensajes de WhatsApp a los deudores (cerca del límite / límite superado). Una función del servidor los envía; si no está
-- configurada quedan «pendiente» y el panel ofrece abrirlos en WhatsApp a mano.
create table if not exists public.avisos_deudor (
  id       bigserial primary key,
  deudor   uuid not null references public.deudores (id) on delete cascade,
  tipo     text not null check (tipo in ('cerca', 'limite')),
  mensaje  text not null,
  telefono text not null default '',
  ts       timestamptz not null default now(),
  estado   text not null default 'pendiente' check (estado in ('pendiente', 'enviado', 'error')),
  detalle  text not null default ''
);
create index if not exists avisos_deudor_estado on public.avisos_deudor (estado, ts desc);
alter table public.avisos_deudor add column if not exists reclamado timestamptz;

-- Servicio de WhatsApp (Cloudflare Worker, supabase/servicio/worker.js): la clave se guarda solo como huella y la
-- dirección del servicio dice adónde avisar cuando nace un aviso pendiente (vacía = sin envío automático).
create table if not exists public.config_servicio (
  id         int primary key default 1 check (id = 1),
  clave_hash text,
  aviso_url  text
);
insert into public.config_servicio (id) values (1) on conflict do nothing;

-- ============================================================
-- TIENDA WEB: zonas, banners, pedidos
-- El público (sin cuenta) solo puede: ver la tienda, crear un pedido y seguir el suyo.
-- ============================================================

create table if not exists public.tienda_config (
  id      int primary key default 1 check (id = 1),
  pausada boolean not null default false,
  cadetes jsonb not null default '[]'
);
insert into public.tienda_config (id) values (1) on conflict (id) do nothing;

create table if not exists public.zonas (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null check (char_length(nombre) between 2 and 60),
  costo        int not null default 0 check (costo >= 0),
  minimo       int not null default 0 check (minimo >= 0),
  gratis_desde int not null default 0 check (gratis_desde >= 0),
  lat          double precision,
  lng          double precision,
  activa       boolean not null default true,
  orden        serial
);

create table if not exists public.banners (
  id     uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 2 and 80),
  texto  text not null default '' check (char_length(texto) <= 160),
  boton  text not null default 'Ver más' check (char_length(boton) <= 40),
  cat    text not null default '',
  href   text not null default '' check (href = '' or href ~ '^(tienda\.html|pedido\.html|#)[^<>"'']*$'),
  tono   text not null default 'productos' check (tono in ('perro', 'gato', 'snacks', 'productos')),
  activo boolean not null default true,
  orden  serial
);

create sequence if not exists public.pedido_numero start 1001;
create table if not exists public.pedidos (
  id          uuid primary key,                       -- lo genera la tienda: reenviar no duplica
  num         int not null unique,
  ts          timestamptz not null default now(),
  nombre      text not null check (char_length(nombre) between 2 and 80),
  tel         text not null check (tel ~ '^09[0-9]{7}$'),
  direccion   text not null check (char_length(direccion) between 4 and 120),
  referencia  text not null default '' check (char_length(referencia) <= 160),
  zona        uuid references public.zonas (id) on delete set null,
  zona_nombre text not null,
  lat         double precision,
  lng         double precision,
  items       jsonb not null,
  subtotal    int not null check (subtotal > 0),
  envio       int not null default 0 check (envio >= 0),
  total       int not null check (total > 0),
  pago        jsonb not null default '{}',
  estado      text not null default 'nuevo' check (estado in ('nuevo', 'preparando', 'en_camino', 'entregado', 'cancelado')),
  aceptado    timestamptz,
  prep        int,
  cadete      text not null default '',
  historial   jsonb not null default '[]',
  venta       uuid not null references public.ventas (id)
);
create index if not exists pedidos_ts on public.pedidos (ts desc);
create index if not exists pedidos_tel on public.pedidos (tel);

-- Freno a los abusos: cuántas veces se pidió o se buscó en la última hora (se guarda una huella, no el dato)
create table if not exists public.tienda_intentos (
  tipo  text not null,
  clave text not null,
  ts    timestamptz not null default now()
);
create index if not exists tienda_intentos_clave on public.tienda_intentos (tipo, clave, ts);

alter table public.tienda_config   enable row level security;
alter table public.zonas           enable row level security;
alter table public.banners         enable row level security;
alter table public.pedidos         enable row level security;
alter table public.tienda_intentos enable row level security;
revoke all on public.tienda_config, public.zonas, public.banners, public.pedidos, public.tienda_intentos from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- ---------- Seguridad: RLS sin políticas = nadie toca las tablas directo ----------

alter table public.perfiles          enable row level security;
alter table public.negocio           enable row level security;
alter table public.categorias        enable row level security;
alter table public.proveedores       enable row level security;
alter table public.productos         enable row level security;
alter table public.compras           enable row level security;
alter table public.compra_items      enable row level security;
alter table public.caja_turnos       enable row level security;
alter table public.caja_movimientos  enable row level security;
alter table public.ventas            enable row level security;
alter table public.venta_items       enable row level security;
alter table public.venta_pagos       enable row level security;
alter table public.stock_movimientos enable row level security;
alter table public.asistencias       enable row level security;
alter table public.auditoria         enable row level security;
alter table public.codigos_sin_cargar enable row level security;
alter table public.deudores           enable row level security;
alter table public.deudor_pagos       enable row level security;
alter table public.avisos_deudor      enable row level security;
alter table public.config_servicio    enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- ---------- Quién es quién ----------

create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = public as $$
  select rol from public.perfiles where id = auth.uid() and activo
$$;

create or replace function public.tiene_rol(variadic roles text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.mi_rol() = any (roles), false)
$$;

create or replace function public.mi_nombre() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(current_setting('lacucha.quien', true), ''), (select nombre from public.perfiles where id = auth.uid()), 'Sistema')
$$;

create or replace function public.exigir_rol(variadic roles text[]) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.tiene_rol(variadic roles) then
    raise exception 'No tenés permiso para hacer esto.' using errcode = '42501';
  end if;
end $$;

create or replace function public.anotar(p_accion text) returns void
language sql security definer set search_path = public as $$
  insert into public.auditoria (usuario, accion) values (public.mi_nombre(), left(p_accion, 300))
$$;

create or replace function public.ms(p_ts timestamptz) returns bigint
language sql immutable as $$ select (extract(epoch from p_ts) * 1000)::bigint $$;

create or replace function public.din(p_c bigint) returns text
language sql immutable as $$
  select '$ ' || replace(to_char(round(p_c / 100.0), 'FM999,999,999'), ',', '.')
$$;

-- Precio que se cobra hoy, en la caja y en la web: el de oferta si es menor
create or replace function public.precio_de(p public.productos) returns int
language sql immutable as $$ select case when p.oferta > 0 and p.oferta < p.precio then p.oferta else p.precio end $$;

-- ---------- Alta de personas ----------

-- La primera cuenta es la de administración; las demás esperan aprobación
create or replace function public.al_crear_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_hay_admin boolean;
  v_nombre text := left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nombre'), ''), split_part(coalesce(new.email, ''), '@', 1)), 80);
begin
  perform pg_advisory_xact_lock(4310);
  select exists (select 1 from public.perfiles where rol = 'admin' and activo) into v_hay_admin;
  insert into public.perfiles (id, nombre, email, rol, activo)
  values (new.id, v_nombre, coalesce(new.email, ''), case when v_hay_admin then 'caja' else 'admin' end, not v_hay_admin)
  on conflict (id) do nothing;
  insert into public.auditoria (usuario, accion)
  values (v_nombre, case when v_hay_admin then 'Pidió acceso al sistema' else 'Creó la cuenta de administración' end);
  return new;
end $$;
drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users for each row execute function public.al_crear_usuario();

-- ---------- Funciones internas ----------

create or replace function public.turno_nombre(p_ts timestamptz default now()) returns text
language sql stable as $$
  select case when extract(hour from p_ts at time zone 'America/Montevideo') + extract(minute from p_ts at time zone 'America/Montevideo') / 60.0 < 14.5 then 'mañana' else 'tarde' end
$$;

create or replace function public.efectivo_esperado(p_turno uuid) returns int
language sql stable security definer set search_path = public as $$
  select t.base
       + coalesce((select sum(p.monto) from public.ventas v join public.venta_pagos p on p.venta = v.id
                    where v.turno = t.id and v.estado = 'ok' and p.medio = 'efectivo'), 0)::int
       + coalesce((select sum(m.monto) from public.caja_movimientos m where m.turno = t.id), 0)::int
       + coalesce((select sum(g.monto) from public.deudor_pagos g where g.turno = t.id and g.medio = 'efectivo'), 0)::int
    from public.caja_turnos t where t.id = p_turno
$$;

create or replace function public.mover_stock(p_prod uuid, p_cant numeric, p_tipo text, p_ref text, p_ts timestamptz default now()) returns void
language plpgsql security definer set search_path = public as $$
declare v_nombre text; v_antes numeric; v_p public.productos;
begin
  select stock into v_antes from public.productos where id = p_prod;
  update public.productos set stock = round(stock + p_cant, 3) where id = p_prod returning * into v_p;
  v_nombre := v_p.nombre;
  insert into public.stock_movimientos (ts, producto, nombre, cant, tipo, ref, usuario) values (p_ts, p_prod, v_nombre, p_cant, p_tipo, p_ref, public.mi_nombre());
  -- Aviso al dueño solo cuando el producto CRUZA el mínimo o se queda sin stock (una vez por cruce, no en cada venta)
  if p_cant < 0 then
    if v_antes > 0 and v_p.stock <= 0 then
      perform public.aviso_dueno('sin_stock', jsonb_build_object('nombre', v_p.nombre));
    elsif v_p.minimo > 0 and v_antes >= v_p.minimo and v_p.stock > 0 and v_p.stock < v_p.minimo then
      perform public.aviso_dueno('stock_bajo', jsonb_build_object('nombre', v_p.nombre, 'stock', v_p.stock, 'minimo', v_p.minimo, 'unidad', v_p.unidad));
    end if;
  end if;
end $$;

-- Una venta con la forma que usa la pantalla
create or replace function public.venta_json(p_id uuid, p_con_costo boolean default true) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', v.id, 'num', v.num, 'ts', public.ms(v.ts), 'turno', v.turno, 'cajeroId', v.cajero_id, 'cajero', v.cajero,
    'total', v.total, 'recibido', v.recibido, 'vuelto', v.vuelto, 'web', v.web, 'pedido', (select d.id from public.pedidos d where d.venta = v.id), 'envio', v.envio, 'estado', v.estado, 'anuladaPor', v.anulada_por, 'motivo', v.motivo, 'fiado', v.deudor_id is not null, 'deudor', v.deudor_id,
    'deudorNombre', (select d.nombre from public.deudores d where d.id = v.deudor_id), 'sync', true, 'act', public.ms(v.actualizado),
    'items', coalesce((select jsonb_agg(jsonb_build_object('p', i.producto, 'n', i.nombre, 'c', i.cant, 'u', i.precio, 's', i.subtotal, 'iva', i.iva, 'k', case when p_con_costo then i.costo else 0 end) order by i.nombre)
                         from public.venta_items i where i.venta = v.id), '[]'::jsonb),
    'pagos', coalesce((select jsonb_agg(jsonb_build_object('m', g.medio, 'monto', g.monto)) from public.venta_pagos g where g.venta = v.id), '[]'::jsonb))
  from public.ventas v where v.id = p_id
$$;

-- ============================================================
-- LECTURA (todo por funciones: según el rol, cada uno ve lo suyo)
-- ============================================================

create or replace function public.mi_perfil() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', id, 'nombre', nombre, 'email', email, 'rol', rol, 'activo', activo) from public.perfiles where id = auth.uid()
$$;

-- Catálogo, equipo, compras, caja… (liviano). La caja nunca recibe los costos.
create or replace function public.snap_base() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_rol text := public.mi_rol();
  v_admin boolean := coalesce(v_rol = 'admin', false);
  v_desde timestamptz := now() - interval '35 days';
  v_abierto uuid;
  r jsonb;
begin
  if v_rol is null then raise exception 'Tu cuenta todavía no tiene acceso. Pedile a administración que la apruebe.' using errcode = '42501'; end if;
  select id into v_abierto from public.caja_turnos where cierre is null;
  r := jsonb_build_object(
    'rol', v_rol,
    'negocio', (select to_jsonb(n) - 'id' || jsonb_build_object('facturaElectronica', false) from public.negocio n where id = 1),
    'categorias', coalesce((select jsonb_agg(nombre order by orden, nombre) from public.categorias), '[]'::jsonb),
    'productos', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'codigo', codigo, 'plu', plu, 'nombre', nombre, 'cat', cat, 'unidad', unidad,
                    'costo', case when v_admin then costo else 0 end, 'precio', precio, 'iva', iva, 'minimo', minimo, 'prov', prov, 'activo', activo, 'stock', stock, 'foto', foto, 'oferta', oferta, 'mascota', mascota, 'destacado', destacado) order by cat, nombre)
                  from public.productos), '[]'::jsonb),
    'contador', jsonb_build_object('venta', coalesce((select max(num) from public.ventas), 0), 'compra', coalesce((select max(num) from public.compras), 0), 'pedido', coalesce((select max(num) from public.pedidos), 1000)),
    'abierto', v_abierto) || public.snap_tienda();
  -- Personas: administración ve a todos; caja, solo su propia cuenta
  r := r || jsonb_build_object('usuarios', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'email', email, 'rol', rol, 'activo', activo) order by creado)
                  from public.perfiles where v_admin or id = auth.uid()), '[]'::jsonb));
  -- Turnos y retiros: administración, los últimos 35 días; caja, solo el turno abierto
  r := r || jsonb_build_object('turnos', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'apertura', public.ms(apertura), 'base', base, 'turno', turno, 'abrioId', abrio_id, 'abrio', abrio,
                    'cierre', public.ms(cierre), 'esperado', esperado, 'contado', contado, 'cerroId', cerro_id, 'cerro', cerro) order by apertura)
                  from public.caja_turnos where (v_admin and apertura >= v_desde) or id = v_abierto), '[]'::jsonb));
  r := r || jsonb_build_object('movCaja', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'turno', m.turno, 'ts', public.ms(m.ts), 'concepto', m.concepto, 'monto', m.monto, 'usuario', m.usuario) order by m.ts)
                  from public.caja_movimientos m join public.caja_turnos t on t.id = m.turno where (v_admin and t.apertura >= v_desde) or t.id = v_abierto), '[]'::jsonb));
  -- Deudores: todos los ven (la caja los necesita para fiar); los pagos, los avisos y los mensajes los ve administración (la caja, solo los del turno abierto)
  r := r || jsonb_build_object(
    'deudores', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'nombre', d.nombre, 'telefono', d.telefono, 'limite', d.limite, 'activo', d.activo, 'saldo', public.saldo_deudor(d.id)) order by d.nombre)
                  from public.deudores d), '[]'::jsonb),
    'pagosDeuda', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'deudor', g.deudor, 'turno', g.turno, 'ts', public.ms(g.ts), 'monto', g.monto, 'medio', g.medio, 'usuario', g.usuario) order by g.ts)
                  from public.deudor_pagos g join public.caja_turnos t on t.id = g.turno where (v_admin and t.apertura >= v_desde) or t.id = v_abierto), '[]'::jsonb),
    'avisosDeuda', case when v_admin then coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'deudor', a.deudor, 'tipo', a.tipo, 'mensaje', a.mensaje, 'telefono', a.telefono, 'ts', public.ms(a.ts), 'estado', a.estado, 'detalle', a.detalle) order by a.ts desc)
                  from (select * from public.avisos_deudor order by ts desc limit 100) a), '[]'::jsonb) else '[]'::jsonb end);
  -- Horarios: administración, todos; caja, los suyos
  r := r || jsonb_build_object('asistencias', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'usuarioId', usuario_id, 'nombre', nombre, 'entrada', public.ms(entrada), 'salida', public.ms(salida)) order by entrada)
                  from public.asistencias where entrada >= v_desde and (v_admin or usuario_id = auth.uid())), '[]'::jsonb));
  if v_admin then
    r := r || jsonb_build_object(
      'proveedores', coalesce((select jsonb_agg(to_jsonb(p) order by nombre) from public.proveedores p), '[]'::jsonb),
      'compras', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'num', c.num, 'ts', public.ms(c.ts), 'prov', c.prov, 'total', c.total, 'recibida', c.recibida, 'recibidaTs', public.ms(c.recibida_ts), 'pagada', c.pagada, 'nota', c.nota,
                    'items', coalesce((select jsonb_agg(jsonb_build_object('p', i.producto, 'n', i.nombre, 'c', i.cant, 'k', i.costo)) from public.compra_items i where i.compra = c.id), '[]'::jsonb)) order by c.ts)
                  from public.compras c where c.ts >= now() - interval '120 days' or not c.recibida or not c.pagada), '[]'::jsonb),
      'movStock', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'ts', public.ms(ts), 'p', producto, 'n', nombre, 'cant', cant, 'tipo', tipo, 'ref', ref, 'usuario', usuario) order by ts)
                  from (select * from public.stock_movimientos order by ts desc limit 400) s), '[]'::jsonb),
      'auditoria', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'ts', public.ms(ts), 'usuario', usuario, 'accion', accion) order by ts)
                  from (select * from public.auditoria order by ts desc limit 400) a), '[]'::jsonb),
      'mensual', coalesce((select jsonb_agg(jsonb_build_object('ts', public.ms(m.mes), 'total', m.total, 'margen', m.margen, 'tickets', m.tickets) order by m.mes) from (
                    select date_trunc('month', v.ts at time zone 'America/Montevideo') at time zone 'America/Montevideo' as mes, sum(v.total)::bigint as total, count(*) as tickets,
                           sum(v.total - v.envio - coalesce((select sum(round(i.costo * i.cant)) from public.venta_items i where i.venta = v.id), 0))::bigint as margen
                      from public.ventas v where v.estado = 'ok'
                       and v.ts >= date_trunc('month', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' - interval '12 months'
                       and v.ts <  date_trunc('month', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo'
                     group by 1) m), '[]'::jsonb),
      'sinCargar', coalesce((select jsonb_agg(jsonb_build_object('codigo', codigo, 'veces', veces, 'primera', public.ms(primera), 'ultima', public.ms(ultima), 'por', por) order by ultima desc)
                  from public.codigos_sin_cargar), '[]'::jsonb));
  else
    r := r || jsonb_build_object('proveedores', '[]'::jsonb, 'compras', '[]'::jsonb, 'movStock', '[]'::jsonb, 'auditoria', '[]'::jsonb, 'mensual', '[]'::jsonb, 'sinCargar', '[]'::jsonb);
  end if;
  return r;
end $$;

-- Ventas: administración, los últimos días (o solo lo que cambió desde la última vez);
-- caja, solo las del turno abierto, sin costos
create or replace function public.snap_ventas(p_desde bigint default null, p_dias int default 35) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_rol text := public.mi_rol();
  v_admin boolean := coalesce(v_rol = 'admin', false);
  v_ini timestamptz := now() - make_interval(days => least(greatest(p_dias, 1), 120));
  v_abierto uuid;
begin
  if v_rol is null then raise exception 'No tenés permiso para hacer esto.' using errcode = '42501'; end if;
  select id into v_abierto from public.caja_turnos where cierre is null;
  return coalesce((select jsonb_agg(public.venta_json(v.id, v_admin) order by v.num)
                     from public.ventas v
                    where (case when p_desde is null then true else public.ms(v.actualizado) > p_desde end)
                      and ((v_admin and v.ts >= v_ini) or (not v_admin and v.turno = v_abierto))), '[]'::jsonb);
end $$;

-- ============================================================
-- ESCRITURA (cada función controla el rol y anota en la auditoría)
-- ============================================================

-- ---------- Caja ----------

create or replace function public.abrir_caja(p_base int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_t public.caja_turnos; v_u public.perfiles;
begin
  perform public.exigir_rol('admin', 'caja');
  if exists (select 1 from public.caja_turnos where cierre is null) then raise exception 'Ya hay una caja abierta: primero cerrá la del turno anterior.' using errcode = 'P0001'; end if;
  if p_base is null or p_base < 0 then raise exception 'Escribí con cuánto efectivo se abre.' using errcode = 'P0001'; end if;
  select * into v_u from public.perfiles where id = auth.uid();
  insert into public.caja_turnos (base, turno, abrio_id, abrio) values (p_base, public.turno_nombre(), v_u.id, v_u.nombre) returning * into v_t;
  perform public.anotar('Abrió la caja del turno ' || v_t.turno || ' con ' || public.din(p_base));
  perform public.aviso_dueno('caja_abierta', jsonb_build_object('turno', v_t.turno, 'abrio', v_t.abrio, 'base', v_t.base, 'ts', public.ms(v_t.apertura)));
  return jsonb_build_object('id', v_t.id, 'apertura', public.ms(v_t.apertura), 'base', v_t.base, 'turno', v_t.turno, 'abrioId', v_t.abrio_id, 'abrio', v_t.abrio, 'cierre', null);
end $$;

-- p_id y p_ts permiten reenviar un retiro hecho sin conexión sin duplicarlo
create or replace function public.egreso_caja(p_concepto text, p_monto int, p_id uuid default null, p_ts bigint default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_t public.caja_turnos; v_id uuid := coalesce(p_id, gen_random_uuid()); v_disp int;
begin
  perform public.exigir_rol('admin', 'caja');
  if exists (select 1 from public.caja_movimientos where id = v_id) then return jsonb_build_object('id', v_id, 'repetido', true); end if;
  select * into v_t from public.caja_turnos where cierre is null;
  if not found then raise exception 'No hay una caja abierta.' using errcode = 'P0001'; end if;
  if char_length(btrim(coalesce(p_concepto, ''))) < 2 or p_monto is null or p_monto < 1 then raise exception 'Completá el concepto y el monto.' using errcode = 'P0001'; end if;
  v_disp := public.efectivo_esperado(v_t.id);
  if p_monto > v_disp then raise exception 'No hay tanto efectivo en la caja (hay %).', public.din(v_disp) using errcode = 'P0001'; end if;
  insert into public.caja_movimientos (id, turno, ts, concepto, monto, usuario)
  values (v_id, v_t.id, coalesce(to_timestamp(p_ts / 1000.0), now()), btrim(p_concepto), -p_monto, public.mi_nombre());
  perform public.anotar('Retiró ' || public.din(p_monto) || ' de la caja: ' || btrim(p_concepto));
  perform public.aviso_dueno('retiro', jsonb_build_object('monto', p_monto, 'concepto', btrim(p_concepto), 'usuario', public.mi_nombre(), 'efectivo', public.efectivo_esperado(v_t.id)));
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.cerrar_caja(p_contado int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_t public.caja_turnos; v_esp int; v_u public.perfiles;
begin
  perform public.exigir_rol('admin', 'caja');
  select * into v_t from public.caja_turnos where cierre is null for update;
  if not found then raise exception 'No hay una caja abierta.' using errcode = 'P0001'; end if;
  if p_contado is null or p_contado < 0 then raise exception 'Escribí cuánto efectivo contaste.' using errcode = 'P0001'; end if;
  select * into v_u from public.perfiles where id = auth.uid();
  v_esp := public.efectivo_esperado(v_t.id);
  update public.caja_turnos set cierre = now(), esperado = v_esp, contado = p_contado, cerro_id = v_u.id, cerro = v_u.nombre where id = v_t.id;
  perform public.anotar('Cerró la caja del turno ' || v_t.turno || ': esperado ' || public.din(v_esp) || ', contado ' || public.din(p_contado)
    || case when p_contado <> v_esp then ' (diferencia ' || case when p_contado > v_esp then '+' else '-' end || public.din(abs(p_contado - v_esp)) || ')' else '' end);
  perform public.aviso_dueno('caja_cerrada', public.resumen_turno_json(v_t.id));
  return jsonb_build_object('esperado', v_esp, 'contado', p_contado, 'diferencia', p_contado - v_esp);
end $$;

-- ---------- Ventas ----------

-- p = {id, num, ts (ms), turno, items:[{p, c}], pagos:[{m, monto}], recibido}
-- El precio sale de la base, nunca de la pantalla. Reenviar la misma venta devuelve la guardada.
create or replace function public.saldo_deudor(p_id uuid) returns int
language sql stable security definer set search_path = public as $$
  select (coalesce((select sum(v.total) from public.ventas v where v.deudor_id = p_id and v.estado = 'ok'), 0)
        - coalesce((select sum(g.monto) from public.deudor_pagos g where g.deudor = p_id), 0))::int
$$;

-- Crea el aviso de WhatsApp cuando el saldo cruza el 80 % del límite o el límite (una sola vez por cruce)
create or replace function public.avisar_deudor(p_id uuid, p_antes int, p_despues int) returns void
language plpgsql security definer set search_path = public as $$
declare d public.deudores; v_neg text; v_tipo text; v_msg text; v_estado text := 'pendiente'; v_det text := '';
begin
  select * into d from public.deudores where id = p_id;
  if not found or d.limite <= 0 then return; end if;
  select nombre into v_neg from public.negocio where id = 1;
  if p_antes < d.limite and p_despues >= d.limite then v_tipo := 'limite';
  elsif p_antes * 10 < d.limite * 8 and p_despues * 10 >= d.limite * 8 then v_tipo := 'cerca';
  else return; end if;
  v_msg := case when v_tipo = 'limite'
    then 'Hola ' || d.nombre || ', te escribimos de ' || v_neg || '. Tu cuenta está en ' || public.din(p_despues) || ' y llegó al límite de ' || public.din(d.limite) || '. Pasá a abonar cuando puedas para seguir comprando a cuenta. ¡Gracias!'
    else 'Hola ' || d.nombre || ', te escribimos de ' || v_neg || '. Tu cuenta está en ' || public.din(p_despues) || ' y te estás acercando a tu límite de ' || public.din(d.limite) || '. Pasá a abonar cuando puedas. ¡Gracias!' end;
  if btrim(d.telefono) = '' then v_estado := 'error'; v_det := 'El deudor no tiene teléfono cargado'; end if;
  insert into public.avisos_deudor (deudor, tipo, mensaje, telefono, estado, detalle) values (d.id, v_tipo, v_msg, d.telefono, v_estado, v_det);
  perform public.aviso_dueno(case when v_tipo = 'limite' then 'deudor_limite' else 'deudor_cerca' end, jsonb_build_object('nombre', d.nombre, 'saldo', p_despues, 'limite', d.limite));
end $$;

create or replace function public.crear_venta(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := (p ->> 'id')::uuid;
  v_u public.perfiles; v_t public.caja_turnos; v_neg public.negocio;
  v_it jsonb; v_prod public.productos; v_c numeric; v_s int;
  v_total int := 0; v_pagado int := 0; v_ef int := 0; v_recibido int; v_vuelto int; v_num int; v_ts timestamptz; v_pg jsonb;
  v_deu public.deudores; v_deu_id uuid := nullif(p ->> 'deudor', '')::uuid; v_saldo0 int := 0;
begin
  perform public.exigir_rol('admin', 'caja');
  if exists (select 1 from public.ventas where id = v_id) then return public.venta_json(v_id, public.tiene_rol('admin')); end if;
  if v_deu_id is not null then
    select * into v_deu from public.deudores where id = v_deu_id;
    if not found or not v_deu.activo then raise exception 'Esa persona ya no está en la lista de deudores.' using errcode = 'P0001'; end if;
    v_saldo0 := public.saldo_deudor(v_deu_id);
  end if;
  select * into v_u from public.perfiles where id = auth.uid();
  select * into v_t from public.caja_turnos where id = (p ->> 'turno')::uuid;
  if not found then raise exception 'Abrí la caja antes de vender.' using errcode = 'P0001'; end if;
  select * into v_neg from public.negocio where id = 1;
  if jsonb_array_length(coalesce(p -> 'items', '[]'::jsonb)) = 0 then raise exception 'El ticket está vacío.' using errcode = 'P0001'; end if;
  v_ts := least(coalesce(to_timestamp(nullif(p ->> 'ts', '')::numeric / 1000.0), now()), now());

  -- 1) total con los precios de la base
  for v_it in select * from jsonb_array_elements(p -> 'items') loop
    select * into v_prod from public.productos where id = (v_it ->> 'p')::uuid;
    if not found or not v_prod.activo then raise exception 'Un producto del ticket ya no está disponible.' using errcode = 'P0001'; end if;
    v_c := case when v_prod.unidad = 'kg' then round((v_it ->> 'c')::numeric, 3) else round((v_it ->> 'c')::numeric) end;
    if not (v_c > 0) then raise exception 'Cantidad inválida en %.', v_prod.nombre using errcode = 'P0001'; end if;
    v_total := v_total + (round(public.precio_de(v_prod) * v_c / 100) * 100)::int;
  end loop;

  -- 2) cobro: los medios habilitados y que cierre justo (una venta fiada no lleva pagos: queda a cuenta del deudor)
  if v_deu_id is not null then
    if jsonb_array_length(coalesce(p -> 'pagos', '[]'::jsonb)) > 0 then raise exception 'Una venta a cuenta no lleva pagos.' using errcode = 'P0001'; end if;
    v_recibido := 0; v_vuelto := 0;
  else
  for v_pg in select * from jsonb_array_elements(coalesce(p -> 'pagos', '[]'::jsonb)) loop
    if coalesce((v_neg.medios ->> (v_pg ->> 'm'))::boolean, false) is not true then raise exception 'Medio de pago no habilitado.' using errcode = 'P0001'; end if;
    v_pagado := v_pagado + (v_pg ->> 'monto')::int;
    if (v_pg ->> 'm') = 'efectivo' then v_ef := v_ef + (v_pg ->> 'monto')::int; end if;
  end loop;
  if v_pagado < v_total then raise exception 'Falta cobrar %.', public.din(v_total - v_pagado) using errcode = 'P0001'; end if;
  if v_pagado > v_total then raise exception 'El cobro no coincide con el total.' using errcode = 'P0001'; end if;
  v_recibido := case when v_ef > 0 then coalesce((p ->> 'recibido')::int, v_ef) else 0 end;
  if v_ef > 0 and v_recibido < v_ef then raise exception 'El efectivo recibido es menor al cobrado.' using errcode = 'P0001'; end if;
  v_vuelto := case when v_ef > 0 then v_recibido - v_ef else 0 end;
  end if;

  -- Fiar por encima del límite solo lo puede autorizar administración (la caja queda bloqueada)
  if v_deu_id is not null and v_deu.limite > 0 and v_saldo0 + v_total > v_deu.limite and not public.tiene_rol('admin') then
    raise exception '% pasaría su límite de % (debe % y esta compra es de %). Avisale a administración.', v_deu.nombre, public.din(v_deu.limite), public.din(v_saldo0), public.din(v_total) using errcode = 'P0001';
  end if;

  -- 3) número de ticket: el de la caja si está libre; si no, el siguiente
  v_num := coalesce(nullif((p ->> 'num')::int, 0), nextval('public.venta_numero')::int);
  if exists (select 1 from public.ventas where num = v_num) then v_num := (select max(num) + 1 from public.ventas); end if;

  insert into public.ventas (id, num, ts, turno, cajero_id, cajero, total, recibido, vuelto, deudor_id)
  values (v_id, v_num, v_ts, v_t.id, v_u.id, v_u.nombre, v_total, v_recibido, v_vuelto, v_deu_id);

  for v_it in select * from jsonb_array_elements(p -> 'items') loop
    select * into v_prod from public.productos where id = (v_it ->> 'p')::uuid;
    v_c := case when v_prod.unidad = 'kg' then round((v_it ->> 'c')::numeric, 3) else round((v_it ->> 'c')::numeric) end;
    v_s := (round(public.precio_de(v_prod) * v_c / 100) * 100)::int;
    insert into public.venta_items (venta, producto, nombre, cant, precio, subtotal, iva, costo) values (v_id, v_prod.id, v_prod.nombre, v_c, public.precio_de(v_prod), v_s, v_prod.iva, v_prod.costo);
    perform public.mover_stock(v_prod.id, -v_c, 'venta', 'Ticket ' || lpad(v_num::text, 6, '0'), v_ts);
  end loop;
  for v_pg in select * from jsonb_array_elements(coalesce(p -> 'pagos', '[]'::jsonb)) loop
    insert into public.venta_pagos (venta, medio, monto) values (v_id, v_pg ->> 'm', (v_pg ->> 'monto')::int);
  end loop;
  if v_deu_id is not null then
    perform public.avisar_deudor(v_deu_id, v_saldo0, v_saldo0 + v_total);
    perform public.anotar('Fió ' || public.din(v_total) || ' a ' || v_deu.nombre || ' (ticket ' || lpad(v_num::text, 6, '0') || ')' || case when v_deu.limite > 0 and v_saldo0 + v_total > v_deu.limite then ' por encima de su límite' else '' end);
  end if;
  return public.venta_json(v_id, public.tiene_rol('admin'));
end $$;

create or replace function public.anular_venta(p_id uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare v public.ventas; i record;
begin
  perform public.exigir_rol('admin');
  select * into v from public.ventas where id = p_id for update;
  if not found or v.estado <> 'ok' then raise exception 'Esta venta ya está anulada.' using errcode = 'P0001'; end if;
  if v.web is not null then raise exception 'Es un pedido de la web: cancelalo desde Pedidos web.' using errcode = 'P0001'; end if;
  if char_length(btrim(coalesce(p_motivo, ''))) < 2 then raise exception 'Escribí el motivo de la anulación.' using errcode = 'P0001'; end if;
  update public.ventas set estado = 'anulada', anulada_por = public.mi_nombre(), motivo = btrim(p_motivo), actualizado = now() where id = p_id;
  for i in select * from public.venta_items where venta = p_id loop
    perform public.mover_stock(i.producto, i.cant, 'anulacion', 'Anuló ticket ' || lpad(v.num::text, 6, '0'));
  end loop;
  perform public.anotar('Anuló el ticket ' || lpad(v.num::text, 6, '0') || ' (' || public.din(v.total) || '): ' || btrim(p_motivo));
  perform public.aviso_dueno('venta_anulada', jsonb_build_object('num', v.num, 'total', v.total, 'motivo', btrim(p_motivo), 'usuario', public.mi_nombre(), 'cajero', v.cajero, 'fiado', v.deudor_id is not null));
end $$;

-- ---------- Productos y stock (solo administración) ----------

-- p = {id?, nombre, cat, unidad, codigo, plu, costo, precio, iva, minimo, prov, stockInicial, foto, oferta, mascota, destacado}
create or replace function public.guardar_producto(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid; v_old public.productos; v_nombre text := btrim(coalesce(p ->> 'nombre', ''));
  v_unidad text := coalesce(p ->> 'unidad', 'u'); v_cod text := btrim(coalesce(p ->> 'codigo', '')); v_plu text := btrim(coalesce(p ->> 'plu', ''));
  v_precio int := (round((p ->> 'precio')::numeric / 100) * 100)::int; v_costo int := (round(coalesce((p ->> 'costo')::numeric, 0) / 100) * 100)::int; v_prov uuid := nullif(p ->> 'prov', '')::uuid;
  v_dup text; v_of int := (round(coalesce(nullif(p ->> 'oferta', '')::numeric, 0) / 100) * 100)::int; v_masc text := coalesce(p ->> 'mascota', '');
begin
  perform public.exigir_rol('admin', 'caja');
  -- La caja puede cambiar el precio y el mínimo de un producto que ya existe; lo demás (nombre, costo, códigos…) es de administración.
  if public.mi_rol() = 'caja' then
    select * into v_old from public.productos where id = v_id for update;
    if v_id is null or not found then raise exception 'Solo administración crea productos.' using errcode = '42501'; end if;
    if not (v_precio > 0) then raise exception 'El precio tiene que ser mayor que cero.' using errcode = 'P0001'; end if;
    update public.productos set precio = v_precio, minimo = coalesce((p ->> 'minimo')::numeric, minimo) where id = v_id;
    perform public.anotar(case when v_old.precio <> v_precio then 'Cambió el precio de ' || v_old.nombre || ': ' || public.din(v_old.precio) || ' → ' || public.din(v_precio) else 'Cambió el mínimo de ' || v_old.nombre end);
    return jsonb_build_object('id', v_id);
  end if;
  if v_of < 0 then v_of := 0; end if;
  if v_of > 0 and v_of >= v_precio then raise exception 'El precio de oferta tiene que ser menor que el precio normal.' using errcode = 'P0001'; end if;
  if v_masc not in ('', 'perro', 'gato', 'otras') then v_masc := ''; end if;
  if char_length(v_nombre) < 2 then raise exception 'Escribí el nombre del producto.' using errcode = 'P0001'; end if;
  if char_length(v_nombre) > 28 then raise exception 'El nombre no puede pasar de 28 letras (para que entre en el ticket).' using errcode = 'P0001'; end if;
  if not (v_precio > 0) then raise exception 'El precio tiene que ser mayor que cero.' using errcode = 'P0001'; end if;
  if v_unidad = 'kg' then v_cod := ''; if v_plu !~ '^[0-9]{5}$' then raise exception 'El PLU de balanza son 5 números.' using errcode = 'P0001'; end if;
  else v_plu := ''; if v_cod <> '' and v_cod !~ '^[0-9]{8,14}$' then raise exception 'El código de barras tiene que tener entre 8 y 14 números.' using errcode = 'P0001'; end if; end if;
  select nombre into v_dup from public.productos where v_cod <> '' and codigo = v_cod and id is distinct from v_id limit 1;
  if v_dup is not null then raise exception 'Ese código ya lo tiene "%".', v_dup using errcode = 'P0001'; end if;
  select nombre into v_dup from public.productos where v_plu <> '' and plu = v_plu and id is distinct from v_id limit 1;
  if v_dup is not null then raise exception 'Ese PLU ya lo tiene "%".', v_dup using errcode = 'P0001'; end if;
  insert into public.categorias (nombre, orden) select p ->> 'cat', coalesce((select max(orden) + 1 from public.categorias), 0) where not exists (select 1 from public.categorias where nombre = p ->> 'cat');

  if v_id is not null then
    select * into v_old from public.productos where id = v_id for update;
    if not found then raise exception 'Producto no encontrado.' using errcode = 'P0001'; end if;
    update public.productos set nombre = v_nombre, cat = p ->> 'cat', unidad = v_unidad, codigo = v_cod, plu = v_plu, costo = v_costo, precio = v_precio,
           iva = coalesce((p ->> 'iva')::int, iva), minimo = coalesce((p ->> 'minimo')::numeric, 0), prov = v_prov, foto = coalesce(p ->> 'foto', foto),
           oferta = case when p ? 'oferta' then v_of else oferta end, mascota = case when p ? 'mascota' then v_masc else mascota end, destacado = coalesce((p ->> 'destacado')::boolean, destacado) where id = v_id;
    perform public.anotar(case when v_old.precio <> v_precio then 'Cambió el precio de ' || v_old.nombre || ': ' || public.din(v_old.precio) || ' → ' || public.din(v_precio) else 'Editó el producto ' || v_old.nombre end);
  else
    insert into public.productos (nombre, cat, unidad, codigo, plu, costo, precio, iva, minimo, prov, stock, foto, oferta, mascota, destacado)
    values (v_nombre, p ->> 'cat', v_unidad, v_cod, v_plu, v_costo, v_precio, coalesce((p ->> 'iva')::int, 22), coalesce((p ->> 'minimo')::numeric, 0), v_prov, coalesce((p ->> 'stockInicial')::numeric, 0), coalesce(p ->> 'foto', ''), v_of, v_masc, coalesce((p ->> 'destacado')::boolean, false))
    returning id into v_id;
    perform public.anotar('Creó el producto ' || v_nombre);
  end if;
  if v_cod <> '' then delete from public.codigos_sin_cargar where codigo = v_cod; end if;
  return jsonb_build_object('id', v_id);
end $$;

-- La caja (o administración) escaneó un código que no está cargado: se anota para que administración lo cargue.
create or replace function public.registrar_codigo(p_codigo text, p_ts bigint default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_cod text := btrim(coalesce(p_codigo, ''));
  v_ts timestamptz := case when p_ts is null then now() else least(to_timestamp(p_ts / 1000.0), now()) end;
begin
  perform public.exigir_rol('admin', 'caja');
  if v_cod !~ '^[0-9]{8,14}$' then raise exception 'Código de barras inválido.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.productos where codigo = v_cod) then return; end if;
  if (select count(*) from public.codigos_sin_cargar) >= 500 and not exists (select 1 from public.codigos_sin_cargar where codigo = v_cod) then return; end if;
  insert into public.codigos_sin_cargar (codigo, veces, primera, ultima, por) values (v_cod, 1, v_ts, v_ts, public.mi_nombre())
  on conflict (codigo) do update set veces = public.codigos_sin_cargar.veces + 1, ultima = greatest(public.codigos_sin_cargar.ultima, excluded.ultima), por = excluded.por;
end $$;

create or replace function public.descartar_codigo(p_codigo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin');
  delete from public.codigos_sin_cargar where codigo = btrim(coalesce(p_codigo, ''));
end $$;

-- Alta y edición de deudores: SOLO administración. La caja únicamente los elige para fiar (no puede crear, renombrar, cambiar el teléfono ni el límite,
-- ni dar de baja: así no se puede inventar un deudor ni redirigir los avisos). Nadie borra deudores: se dan de baja y queda el historial.
create or replace function public.guardar_deudor(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid; v_nombre text := btrim(coalesce(p ->> 'nombre', '')); v_tel text := btrim(coalesce(p ->> 'telefono', ''));
  v_lim int := greatest(0, (round(coalesce((p ->> 'limite')::numeric, 0) / 100) * 100)::int); v_old public.deudores;
begin
  perform public.exigir_rol('admin');
  if char_length(v_nombre) < 2 then raise exception 'Escribí el nombre.' using errcode = 'P0001'; end if;
  if v_tel !~ '^[0-9 +()-]{0,30}$' then raise exception 'El teléfono solo puede llevar números.' using errcode = 'P0001'; end if;
  if v_id is not null then
    select * into v_old from public.deudores where id = v_id for update;
    if not found then raise exception 'Deudor no encontrado.' using errcode = 'P0001'; end if;
    update public.deudores set nombre = v_nombre, telefono = v_tel, limite = v_lim, activo = coalesce((p ->> 'activo')::boolean, activo) where id = v_id;
    perform public.anotar('Editó al deudor ' || v_nombre || ' (límite ' || public.din(v_lim) || case when coalesce((p ->> 'activo')::boolean, v_old.activo) then '' else ', dado de baja' end || ')');
  else
    insert into public.deudores (nombre, telefono, limite) values (v_nombre, v_tel, v_lim) returning id into v_id;
    perform public.anotar('Agregó al deudor ' || v_nombre);
  end if;
  return jsonb_build_object('id', v_id);
end $$;

-- Cobro de una deuda: entra en la caja del turno abierto (el efectivo suma al efectivo esperado)
create or replace function public.cobrar_deuda(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := (p ->> 'id')::uuid; v_deu uuid := (p ->> 'deudor')::uuid; v_monto int := round((p ->> 'monto')::numeric)::int; v_medio text := coalesce(p ->> 'medio', 'efectivo');
  v_t public.caja_turnos; v_n public.negocio; v_d public.deudores; v_saldo int; v_ts timestamptz;
begin
  perform public.exigir_rol('admin', 'caja');
  if exists (select 1 from public.deudor_pagos where id = v_id) then return jsonb_build_object('saldo', public.saldo_deudor(v_deu)); end if;
  select * into v_d from public.deudores where id = v_deu;
  if not found then raise exception 'Deudor no encontrado.' using errcode = 'P0001'; end if;
  select * into v_t from public.caja_turnos where cierre is null;
  if not found then raise exception 'Abrí la caja para cobrar una deuda.' using errcode = 'P0001'; end if;
  select * into v_n from public.negocio where id = 1;
  if coalesce((v_n.medios ->> v_medio)::boolean, false) is not true then raise exception 'Medio de pago no habilitado.' using errcode = 'P0001'; end if;
  v_saldo := public.saldo_deudor(v_deu);
  if not (v_monto > 0) then raise exception 'Escribí cuánto pagó.' using errcode = 'P0001'; end if;
  if v_monto > v_saldo then raise exception 'La deuda es de %.', public.din(v_saldo) using errcode = 'P0001'; end if;
  v_ts := least(coalesce(to_timestamp(nullif(p ->> 'ts', '')::numeric / 1000.0), now()), now());
  insert into public.deudor_pagos (id, deudor, turno, ts, monto, medio, usuario) values (v_id, v_deu, v_t.id, v_ts, v_monto, v_medio, public.mi_nombre());
  perform public.anotar('Cobró ' || public.din(v_monto) || ' de la deuda de ' || v_d.nombre || ' (' || v_medio || ')');
  perform public.aviso_dueno('deuda_cobrada', jsonb_build_object('deudor', v_d.nombre, 'monto', v_monto, 'medio', v_medio, 'usuario', public.mi_nombre(), 'saldo', v_saldo - v_monto));
  return jsonb_build_object('saldo', v_saldo - v_monto);
end $$;

create or replace function public.marcar_aviso(p_id bigint, p_estado text, p_detalle text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin');
  if p_estado not in ('pendiente', 'enviado', 'error') then raise exception 'Estado inválido.' using errcode = 'P0001'; end if;
  update public.avisos_deudor set estado = p_estado, detalle = left(coalesce(p_detalle, ''), 200) where id = p_id;
end $$;

-- ---------- Servicio de WhatsApp (Cloudflare) ----------
-- Se corre a mano en el SQL Editor (nadie más puede): select public.crear_clave_servicio();  → devuelve la clave UNA vez.
create or replace function public.crear_clave_servicio() returns text
language plpgsql security definer set search_path = public as $$
declare v_clave text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  update public.config_servicio set clave_hash = encode(sha256(convert_to(v_clave, 'UTF8')), 'hex') where id = 1;
  return v_clave;
end $$;

create or replace function public.servicio_validar(p_clave text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(p_clave, '') = '' or not exists (
       select 1 from public.config_servicio
        where id = 1 and clave_hash = encode(sha256(convert_to(p_clave, 'UTF8')), 'hex')) then
    raise exception 'Clave del servicio incorrecta.' using errcode = '42501';
  end if;
end $$;

-- El servicio pide el aviso: solo si sigue pendiente y nadie lo tomó en los últimos 5 minutos (evita mandarlo dos veces)
create or replace function public.servicio_aviso(p_clave text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.avisos_deudor;
begin
  perform public.servicio_validar(p_clave);
  update public.avisos_deudor set reclamado = now()
   where id = p_id and estado = 'pendiente' and (reclamado is null or reclamado < now() - interval '5 minutes')
   returning * into a;
  if not found then return null; end if;
  return jsonb_build_object('id', a.id, 'mensaje', a.mensaje, 'telefono', a.telefono);
end $$;

create or replace function public.servicio_resultado(p_clave text, p_id bigint, p_estado text, p_detalle text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.servicio_validar(p_clave);
  if p_estado not in ('enviado', 'error') then raise exception 'Estado inválido.' using errcode = 'P0001'; end if;
  update public.avisos_deudor set estado = p_estado, detalle = left(coalesce(p_detalle, ''), 200) where id = p_id and estado = 'pendiente';
end $$;

-- Cuando nace un aviso pendiente, la base le avisa al servicio. Nunca frena la venta: si algo falla, el aviso queda
-- «Pendiente» y se puede mandar a mano desde el panel.
create extension if not exists pg_net with schema extensions;
create or replace function public.al_crear_aviso_deudor() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_url text;
begin
  select aviso_url into v_url from public.config_servicio where id = 1;
  if coalesce(v_url, '') = '' or new.estado <> 'pendiente' then return new; end if;
  begin
    perform net.http_post(url := v_url, body := jsonb_build_object('aviso', new.id),
                          headers := '{"Content-Type": "application/json"}'::jsonb);
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists al_crear_aviso_deudor on public.avisos_deudor;
create trigger al_crear_aviso_deudor after insert on public.avisos_deudor
  for each row execute function public.al_crear_aviso_deudor();

create or replace function public.activar_producto(p_id uuid, p_activo boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_n text;
begin
  perform public.exigir_rol('admin');
  update public.productos set activo = p_activo where id = p_id returning nombre into v_n;
  if v_n is null then raise exception 'Producto no encontrado.' using errcode = 'P0001'; end if;
  perform public.anotar((case when p_activo then 'Reactivó ' else 'Dio de baja ' end) || v_n);
end $$;

create or replace function public.ajustar_stock(p_id uuid, p_delta numeric, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare v_n text;
begin
  perform public.exigir_rol('admin', 'caja');
  select nombre into v_n from public.productos where id = p_id;
  if v_n is null then raise exception 'Producto no encontrado.' using errcode = 'P0001'; end if;
  if p_delta is null or p_delta = 0 then raise exception 'Escribí cuánto sumar o restar.' using errcode = 'P0001'; end if;
  if char_length(btrim(coalesce(p_motivo, ''))) < 2 then raise exception 'Escribí el motivo.' using errcode = 'P0001'; end if;
  perform public.mover_stock(p_id, p_delta, 'ajuste', btrim(p_motivo));
  perform public.anotar('Ajustó el stock de ' || v_n || ' (' || case when p_delta > 0 then '+' else '' end || trim(trailing '.' from trim(trailing '0' from p_delta::text)) || '): ' || btrim(p_motivo));
end $$;

-- ---------- Proveedores y compras (solo administración) ----------

create or replace function public.guardar_proveedor(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; v_n text := btrim(coalesce(p ->> 'nombre', ''));
begin
  perform public.exigir_rol('admin');
  if char_length(v_n) < 2 then raise exception 'Escribí el nombre del proveedor.' using errcode = 'P0001'; end if;
  if v_id is null then
    insert into public.proveedores (nombre, contacto, telefono, email, rubro) values (v_n, coalesce(p ->> 'contacto', ''), coalesce(p ->> 'telefono', ''), coalesce(p ->> 'email', ''), coalesce(p ->> 'rubro', '')) returning id into v_id;
    perform public.anotar('Creó el proveedor ' || v_n);
  else
    update public.proveedores set nombre = v_n, contacto = coalesce(p ->> 'contacto', ''), telefono = coalesce(p ->> 'telefono', ''), email = coalesce(p ->> 'email', ''), rubro = coalesce(p ->> 'rubro', '') where id = v_id;
    perform public.anotar('Editó el proveedor ' || v_n);
  end if;
  return jsonb_build_object('id', v_id);
end $$;

-- p = {prov, nota, items:[{p, c, k}]}
create or replace function public.guardar_compra(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_it jsonb; v_prod public.productos; v_total int := 0; v_c numeric; v_k int; v_num int; v_prov text;
begin
  perform public.exigir_rol('admin');
  select nombre into v_prov from public.proveedores where id = nullif(p ->> 'prov', '')::uuid;
  if v_prov is null then raise exception 'Elegí el proveedor.' using errcode = 'P0001'; end if;
  if jsonb_array_length(coalesce(p -> 'items', '[]'::jsonb)) = 0 then raise exception 'Agregá al menos un producto.' using errcode = 'P0001'; end if;
  insert into public.compras (prov, nota) values ((p ->> 'prov')::uuid, coalesce(p ->> 'nota', '')) returning id, num into v_id, v_num;
  for v_it in select * from jsonb_array_elements(p -> 'items') loop
    select * into v_prod from public.productos where id = (v_it ->> 'p')::uuid;
    v_c := (v_it ->> 'c')::numeric; v_k := round(coalesce((v_it ->> 'k')::numeric, 0));
    if v_prod.id is null or not (v_c > 0) then continue; end if;
    insert into public.compra_items (compra, producto, nombre, cant, costo) values (v_id, v_prod.id, v_prod.nombre, v_c, v_k);
    v_total := v_total + round(v_c * v_k)::int;
  end loop;
  if v_total = 0 and not exists (select 1 from public.compra_items where compra = v_id) then raise exception 'Agregá al menos un producto.' using errcode = 'P0001'; end if;
  update public.compras set total = v_total where id = v_id;
  perform public.anotar('Registró la compra C-' || lpad(v_num::text, 4, '0') || ' a ' || v_prov || ' por ' || public.din(v_total));
  return jsonb_build_object('id', v_id, 'num', v_num);
end $$;

create or replace function public.recibir_compra(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v public.compras; i record;
begin
  perform public.exigir_rol('admin');
  select * into v from public.compras where id = p_id for update;
  if not found or v.recibida then raise exception 'Esta compra ya fue recibida.' using errcode = 'P0001'; end if;
  for i in select * from public.compra_items where compra = p_id loop
    perform public.mover_stock(i.producto, i.cant, 'compra', 'Compra C-' || lpad(v.num::text, 4, '0'));
    if i.costo > 0 then update public.productos set costo = i.costo where id = i.producto; end if;
  end loop;
  update public.compras set recibida = true, recibida_ts = now() where id = p_id;
  perform public.anotar('Recibió la compra C-' || lpad(v.num::text, 4, '0') || ' (el stock subió)');
  perform public.aviso_dueno('mercaderia', jsonb_build_object('num', v.num, 'total', v.total, 'proveedor', coalesce((select nombre from public.proveedores where id = v.prov), 'Proveedor'), 'usuario', public.mi_nombre(),
    'items', (select count(*) from public.compra_items where compra = p_id),
    'lista', coalesce((select jsonb_agg(jsonb_build_object('nombre', x.nombre, 'cant', x.cant)) from (select nombre, cant from public.compra_items where compra = p_id order by nombre limit 8) x), '[]'::jsonb)));
end $$;

create or replace function public.pagar_compra(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_num int;
begin
  perform public.exigir_rol('admin');
  update public.compras set pagada = true where id = p_id returning num into v_num;
  if v_num is null then raise exception 'Compra no encontrada.' using errcode = 'P0001'; end if;
  perform public.anotar('Marcó como paga la compra C-' || lpad(v_num::text, 4, '0'));
end $$;

-- ---------- Equipo y horarios ----------

-- Las personas se crean solas al registrarse; administración las aprueba y les da un rol
create or replace function public.guardar_usuario(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid := (p ->> 'id')::uuid; v_old public.perfiles; v_rol text := coalesce(p ->> 'rol', 'caja'); v_activo boolean := coalesce((p ->> 'activo')::boolean, false); v_n text := btrim(coalesce(p ->> 'nombre', ''));
begin
  perform public.exigir_rol('admin');
  select * into v_old from public.perfiles where id = v_id for update;
  if not found then raise exception 'Persona no encontrada.' using errcode = 'P0001'; end if;
  if char_length(v_n) < 2 then raise exception 'Escribí el nombre.' using errcode = 'P0001'; end if;
  if v_rol not in ('admin', 'caja') then raise exception 'Rol inválido.' using errcode = 'P0001'; end if;
  if v_id = auth.uid() and (v_rol <> v_old.rol or v_activo <> v_old.activo) then raise exception 'No podés cambiar tu propio rol ni desactivarte.' using errcode = '42501'; end if;
  if v_old.rol = 'admin' and v_old.activo and (v_rol <> 'admin' or not v_activo) and (select count(*) from public.perfiles where rol = 'admin' and activo) < 2 then
    raise exception 'Tiene que quedar al menos una cuenta de administración activa.' using errcode = 'P0001'; end if;
  update public.perfiles set nombre = v_n, rol = v_rol, activo = v_activo where id = v_id;
  perform public.anotar(case when v_activo and not v_old.activo then 'Aprobó a ' when not v_activo and v_old.activo then 'Desactivó a ' when v_rol <> v_old.rol then 'Cambió el rol de ' else 'Editó a ' end || v_n || ' (' || v_rol || ')');
end $$;

create or replace function public.marcar_asistencia() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_a public.asistencias; v_u public.perfiles;
begin
  perform public.exigir_rol('admin', 'caja');
  select * into v_u from public.perfiles where id = auth.uid();
  select * into v_a from public.asistencias where usuario_id = v_u.id and salida is null order by entrada desc limit 1 for update;
  if found then
    update public.asistencias set salida = now() where id = v_a.id;
    perform public.anotar('Terminó la jornada');
    if v_u.rol <> 'admin' then perform public.aviso_dueno('jornada_fin', jsonb_build_object('nombre', v_u.nombre, 'entrada', public.ms(v_a.entrada), 'salida', public.ms(now()))); end if;
    return jsonb_build_object('estado', 'salida', 'entrada', public.ms(v_a.entrada), 'salida', public.ms(now()));
  end if;
  insert into public.asistencias (usuario_id, nombre) values (v_u.id, v_u.nombre) returning * into v_a;
  perform public.anotar('Empezó la jornada');
  if v_u.rol <> 'admin' then perform public.aviso_dueno('jornada_inicio', jsonb_build_object('nombre', v_u.nombre, 'entrada', public.ms(v_a.entrada))); end if;
  return jsonb_build_object('estado', 'entrada', 'entrada', public.ms(v_a.entrada), 'salida', null);
end $$;

-- ---------- Ajustes del negocio ----------

create or replace function public.guardar_negocio(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin');
  update public.negocio set
    nombre = left(coalesce(nullif(btrim(p ->> 'nombre'), ''), nombre), 120), rubro = left(coalesce(p ->> 'rubro', rubro), 120),
    direccion = left(coalesce(p ->> 'direccion', direccion), 120), telefono = left(coalesce(p ->> 'telefono', telefono), 120), rut = left(coalesce(p ->> 'rut', rut), 120),
    pie = left(coalesce(p ->> 'pie', pie), 120), barrio = left(coalesce(p ->> 'barrio', barrio), 120), horario = left(coalesce(p ->> 'horario', horario), 120),
    whatsapp = left(coalesce(p ->> 'whatsapp', whatsapp), 120), instagram = left(coalesce(p ->> 'instagram', instagram), 120), regimen = case when p ->> 'regimen' in ('monotributo', 'iva') then p ->> 'regimen' else regimen end,
    medios = coalesce(p -> 'medios', medios), balanza = coalesce(p -> 'balanza', balanza)
  where id = 1;
  perform public.anotar('Cambió los ajustes del negocio');
end $$;

-- ---------- Asistente de WhatsApp (la dueña le escribe y contesta con los datos del momento) ----------
-- El Worker (supabase/servicio/worker.js) pregunta con asistente_consulta(): necesita la clave del servicio y un celular
-- habilitado acá. Solo LEE: no puede cobrar, anular ni cambiar nada. A números no habilitados no se les contesta.

create table if not exists public.asistente_telefonos (
  telefono text primary key check (telefono ~ '^\d{8,15}$'),
  nombre   text not null default '' check (char_length(nombre) <= 60),
  creado   timestamptz not null default now()
);
alter table public.asistente_telefonos enable row level security;
revoke all on public.asistente_telefonos from anon, authenticated;

-- Celular uruguayo «099 123 456» → «59899123456» (como lo manda WhatsApp)
create or replace function public.asistente_normalizar(p_telefono text) returns text
language sql immutable set search_path = public as $$
  select case
    when v ~ '^09\d{7}$' then '598' || substr(v, 2)
    when v ~ '^9\d{7}$'  then '598' || v
    when v ~ '^00\d+$'   then substr(v, 3)
    else v end
  from (select regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g') as v) x
$$;

create or replace function public.asistente_estado() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin');
  return jsonb_build_object(
    'clave', (select clave_hash is not null from public.config_servicio where id = 1),
    'telefonos', coalesce((select jsonb_agg(jsonb_build_object('telefono', telefono, 'nombre', nombre, 'creado', public.ms(creado)) order by creado)
                             from public.asistente_telefonos), '[]'::jsonb));
end $$;

create or replace function public.asistente_agregar(p_telefono text, p_nombre text) returns void
language plpgsql security definer set search_path = public as $$
declare v text := public.asistente_normalizar(p_telefono);
begin
  perform public.exigir_rol('admin');
  if v !~ '^\d{8,15}$' then
    raise exception 'Revisá el número: tiene que ser un celular con WhatsApp, por ejemplo 099 123 456.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.asistente_telefonos) >= 10 and not exists (select 1 from public.asistente_telefonos where telefono = v) then
    raise exception 'Ya hay 10 números habilitados: quitá alguno antes de sumar otro.' using errcode = 'P0001';
  end if;
  insert into public.asistente_telefonos (telefono, nombre) values (v, left(btrim(coalesce(p_nombre, '')), 60))
    on conflict (telefono) do update set nombre = excluded.nombre;
  perform public.anotar('Habilitó el WhatsApp +' || v || ' para consultar al asistente');
end $$;

create or replace function public.asistente_quitar(p_telefono text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin');
  delete from public.asistente_telefonos where telefono = public.asistente_normalizar(p_telefono);
  if found then perform public.anotar('Quitó el WhatsApp +' || public.asistente_normalizar(p_telefono) || ' del asistente'); end if;
end $$;

-- Clave y número habilitado: lo mismo para todas las consultas del asistente
create or replace function public.asistente_validar(p_clave text, p_telefono text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.servicio_validar(p_clave);
  if not exists (select 1 from public.asistente_telefonos where telefono = p_telefono) then
    raise exception 'Este número no está habilitado.' using errcode = '42501';
  end if;
end $$;

-- Lo que el asistente puede contar: foto del momento + números del período pedido (montos en centavos)
create or replace function public.asistente_consulta(p_clave text, p_telefono text,
                                                     p_desde timestamptz default null, p_hasta timestamptz default null)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_hoy   timestamptz := date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo';
  v_man   timestamptz := v_hoy + interval '1 day';
  v_desde timestamptz := coalesce(p_desde, v_hoy);
  v_hasta timestamptz := coalesce(p_hasta, v_man);
  v_caja  public.caja_turnos;
begin
  perform public.asistente_validar(p_clave, p_telefono);
  if v_hasta <= v_desde or v_hasta - v_desde > interval '400 days' then
    raise exception 'Período no válido.' using errcode = 'P0001';
  end if;
  select * into v_caja from public.caja_turnos where cierre is null;

  return jsonb_build_object(
    'ahora', now(),
    'quien', (select nombre from public.asistente_telefonos where telefono = p_telefono),
    'negocio', (select nombre from public.negocio where id = 1),
    'periodo', jsonb_build_object(
      'desde', v_desde, 'hasta', v_hasta,
      'ventas', (select coalesce(sum(total), 0) from public.ventas where estado = 'ok' and deudor_id is null and ts >= v_desde and ts < v_hasta),
      'tickets', (select count(*) from public.ventas where estado = 'ok' and deudor_id is null and ts >= v_desde and ts < v_hasta),
      'fiado', (select coalesce(sum(total), 0) from public.ventas where estado = 'ok' and deudor_id is not null and ts >= v_desde and ts < v_hasta),
      'tickets_fiado', (select count(*) from public.ventas where estado = 'ok' and deudor_id is not null and ts >= v_desde and ts < v_hasta),
      'anuladas', (select count(*) from public.ventas where estado = 'anulada' and ts >= v_desde and ts < v_hasta),
      'por_medio', coalesce((select jsonb_object_agg(medio, s) from (
                     select g.medio, sum(g.monto) as s from public.venta_pagos g join public.ventas v on v.id = g.venta
                      where v.estado = 'ok' and v.ts >= v_desde and v.ts < v_hasta group by g.medio) m), '{}'::jsonb),
      'cobros_deuda', (select coalesce(sum(monto), 0) from public.deudor_pagos where ts >= v_desde and ts < v_hasta),
      'cobros_deuda_n', (select count(*) from public.deudor_pagos where ts >= v_desde and ts < v_hasta),
      'cobros_deuda_medio', coalesce((select jsonb_object_agg(medio, s) from (
                     select medio, sum(monto) as s from public.deudor_pagos where ts >= v_desde and ts < v_hasta group by medio) m), '{}'::jsonb),
      'top', coalesce((select jsonb_agg(jsonb_build_object('nombre', t.nombre, 'cant', t.cant, 'monto', t.monto, 'unidad', t.unidad) order by t.monto desc)
                         from (select i.nombre, sum(i.cant) as cant, sum(i.subtotal) as monto, max(p.unidad) as unidad
                                 from public.venta_items i join public.ventas v on v.id = i.venta left join public.productos p on p.id = i.producto
                                where v.estado = 'ok' and v.ts >= v_desde and v.ts < v_hasta
                                group by i.nombre order by sum(i.subtotal) desc limit 5) t), '[]'::jsonb)),
    'caja', case when v_caja.id is null then jsonb_build_object('abierta', false,
                   'ultimo', (select jsonb_build_object('cierre', cierre, 'esperado', esperado, 'contado', contado, 'cerro', cerro)
                                from public.caja_turnos where cierre is not null order by cierre desc limit 1))
            else jsonb_build_object('abierta', true, 'apertura', v_caja.apertura, 'turno', v_caja.turno, 'abrio', v_caja.abrio,
                   'base', v_caja.base, 'efectivo', public.efectivo_esperado(v_caja.id),
                   'ventas', (select coalesce(sum(total), 0) from public.ventas where turno = v_caja.id and estado = 'ok' and deudor_id is null)) end,
    'stock', jsonb_build_object(
      'productos', (select count(*) from public.productos where activo),
      'sin_stock_n', (select count(*) from public.productos where activo and stock <= 0),
      'sin_stock', coalesce((select jsonb_agg(nombre order by nombre) from (select nombre from public.productos where activo and stock <= 0 order by nombre limit 15) x), '[]'::jsonb),
      'bajo_n', (select count(*) from public.productos where activo and stock > 0 and stock < minimo),
      'bajo', coalesce((select jsonb_agg(jsonb_build_object('nombre', nombre, 'stock', stock, 'minimo', minimo, 'unidad', unidad) order by nombre)
                          from (select * from public.productos where activo and stock > 0 and stock < minimo order by nombre limit 15) x), '[]'::jsonb)),
    'deudores', jsonb_build_object(
      'total', (select coalesce(sum(s), 0) from (select public.saldo_deudor(id) as s from public.deudores) x where s > 0),
      'n', (select count(*) from (select public.saldo_deudor(id) as s from public.deudores) x where s > 0),
      'lista', coalesce((select jsonb_agg(jsonb_build_object('nombre', d.nombre, 'saldo', d.saldo, 'limite', d.limite) order by d.saldo desc)
                          from (select nombre, public.saldo_deudor(id) as saldo, limite from public.deudores where activo) d where d.saldo > 0), '[]'::jsonb)),
    'compras', jsonb_build_object(
      'sin_recibir', (select count(*) from public.compras where not recibida),
      'sin_pagar', (select count(*) from public.compras where not pagada),
      'sin_pagar_total', (select coalesce(sum(total), 0) from public.compras where not pagada)),
    'trabajando', coalesce((select jsonb_agg(jsonb_build_object('nombre', nombre, 'desde', entrada) order by entrada)
                              from public.asistencias where salida is null), '[]'::jsonb)
  );
end $$;

-- Un producto puntual: «¿cuánto stock hay de arroz?», «¿a cuánto está la yerba?»
create or replace function public.asistente_producto(p_clave text, p_telefono text, p_texto text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v text := btrim(coalesce(p_texto, ''));
begin
  perform public.asistente_validar(p_clave, p_telefono);
  if char_length(v) < 2 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('nombre', nombre, 'stock', stock, 'minimo', minimo, 'precio', precio, 'unidad', unidad, 'cat', cat) order by nombre)
                     from (select * from public.productos
                            where activo and (translate(lower(nombre), 'áéíóúü', 'aeiouu') like '%' || translate(lower(v), 'áéíóúü', 'aeiouu') || '%'
                                              or codigo = v)
                            order by nombre limit 6) x), '[]'::jsonb);
end $$;

-- ---------- Avisos al dueño por WhatsApp ----------
-- El sistema anota un evento (entra alguien a trabajar, se abre o cierra la caja, llega mercadería, se acaba un producto, un deudor
-- llega al límite, un retiro, una venta anulada, un cobro de deuda) y le avisa al Worker, que se lo manda a los celulares habilitados.
-- NUNCA se avisa de cada venta. Si algo falla, el aviso se pierde pero la operación sigue igual.

-- Para saber si se puede escribirle libre a cada celular (WhatsApp lo permite 24 h después de su último mensaje)
alter table public.asistente_telefonos add column if not exists ultimo_mensaje timestamptz;

create table if not exists public.avisos_dueno (
  id        bigserial primary key,
  tipo      text not null,
  datos     jsonb not null default '{}',
  ts        timestamptz not null default now(),
  reclamado timestamptz,
  enviado   timestamptz
);
create index if not exists avisos_dueno_ts on public.avisos_dueno (ts desc);
alter table public.avisos_dueno enable row level security;
revoke all on public.avisos_dueno from anon, authenticated;
revoke all on sequence public.avisos_dueno_id_seq from anon, authenticated;

create or replace function public.aviso_dueno(p_tipo text, p_datos jsonb default '{}') returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.avisos_dueno (tipo, datos) values (p_tipo, coalesce(p_datos, '{}'::jsonb));
  delete from public.avisos_dueno where ts < now() - interval '60 days';
exception when others then null;
end $$;

-- Lo que pasó en un turno, para el aviso de cierre de caja (montos en centavos)
create or replace function public.resumen_turno_json(p_turno uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'turno', t.turno, 'abrio', t.abrio, 'cerro', t.cerro, 'apertura', public.ms(t.apertura), 'cierre', public.ms(t.cierre),
    'base', t.base, 'esperado', t.esperado, 'contado', t.contado,
    'ventas', (select coalesce(sum(v.total), 0) from public.ventas v where v.turno = t.id and v.estado = 'ok' and v.deudor_id is null),
    'tickets', (select count(*) from public.ventas v where v.turno = t.id and v.estado = 'ok' and v.deudor_id is null),
    'por_medio', coalesce((select jsonb_object_agg(medio, s) from (select g.medio, sum(g.monto) as s from public.venta_pagos g join public.ventas v on v.id = g.venta
                            where v.turno = t.id and v.estado = 'ok' group by g.medio) m), '{}'::jsonb),
    'fiado', (select coalesce(sum(v.total), 0) from public.ventas v where v.turno = t.id and v.estado = 'ok' and v.deudor_id is not null),
    'tickets_fiado', (select count(*) from public.ventas v where v.turno = t.id and v.estado = 'ok' and v.deudor_id is not null),
    'cobros_deuda', (select coalesce(sum(g.monto), 0) from public.deudor_pagos g where g.turno = t.id),
    'cobros_deuda_n', (select count(*) from public.deudor_pagos g where g.turno = t.id),
    'cobros_deuda_efectivo', (select coalesce(sum(g.monto), 0) from public.deudor_pagos g where g.turno = t.id and g.medio = 'efectivo'),
    'retiros', (select coalesce(-sum(m.monto), 0) from public.caja_movimientos m where m.turno = t.id),
    'retiros_n', (select count(*) from public.caja_movimientos m where m.turno = t.id),
    'anuladas', (select count(*) from public.ventas v where v.turno = t.id and v.estado = 'anulada'))
  from public.caja_turnos t where t.id = p_turno
$$;

-- Cuando se anota un evento, la base le avisa al Worker (mismo servicio que los avisos a deudores: /aviso → /evento)
create or replace function public.al_crear_aviso_dueno() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_url text;
begin
  select regexp_replace(aviso_url, '/aviso/?$', '/evento') into v_url from public.config_servicio where id = 1;
  if coalesce(v_url, '') = '' then return new; end if;
  begin
    perform net.http_post(url := v_url, body := jsonb_build_object('evento', new.id), headers := '{"Content-Type": "application/json"}'::jsonb);
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists al_crear_aviso_dueno on public.avisos_dueno;
create trigger al_crear_aviso_dueno after insert on public.avisos_dueno
  for each row execute function public.al_crear_aviso_dueno();

-- El Worker pide el evento: una sola vez, con los celulares habilitados y si se les puede escribir libre
create or replace function public.servicio_evento(p_clave text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.avisos_dueno;
begin
  perform public.servicio_validar(p_clave);
  update public.avisos_dueno set reclamado = now()
   where id = p_id and enviado is null and (reclamado is null or reclamado < now() - interval '5 minutes')
   returning * into a;
  if not found then return null; end if;
  return jsonb_build_object('id', a.id, 'tipo', a.tipo, 'datos', a.datos, 'ts', public.ms(a.ts),
    'negocio', (select nombre from public.negocio where id = 1),
    'destinatarios', coalesce((select jsonb_agg(jsonb_build_object('telefono', telefono, 'nombre', nombre,
                                 'ventana', coalesce(ultimo_mensaje > now() - interval '23 hours 50 minutes', false))) from public.asistente_telefonos), '[]'::jsonb));
end $$;

create or replace function public.servicio_evento_hecho(p_clave text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.servicio_validar(p_clave);
  update public.avisos_dueno set enviado = now() where id = p_id;
end $$;

-- El asistente anota que ese celular le escribió (abre la ventana de 24 h para los avisos)
create or replace function public.asistente_visto(p_clave text, p_telefono text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.asistente_validar(p_clave, p_telefono);
  update public.asistente_telefonos set ultimo_mensaje = now() where telefono = p_telefono;
end $$;

create or replace function public.celular_uy(p text) returns text
language sql immutable set search_path = public as $$
  select case when v ~ '^09[0-9]{7}$' then v else '' end
    from (select case when d like '598%' then '0' || substr(d, 4) else d end as v from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) a) b
$$;

-- Dirección de internet de quien llama (la pone la entrada de Supabase), como huella
create or replace function public.huella_visita() returns text
language plpgsql stable set search_path = public as $$
declare h jsonb; v text;
begin
  h := nullif(current_setting('request.headers', true), '')::jsonb;
  v := coalesce(h ->> 'cf-connecting-ip', btrim(split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1)));
  return encode(sha256(convert_to('la-cucha' || coalesce(v, ''), 'UTF8')), 'hex');
exception when others then return 'sin-dato';
end $$;

-- true si todavía puede; anota el intento
create or replace function public.puede_intentar(p_tipo text, p_clave text, p_max int, p_lapso interval) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from public.tienda_intentos where ts < now() - interval '1 day';
  if (select count(*) from public.tienda_intentos where tipo = p_tipo and clave = p_clave and ts > now() - p_lapso) >= p_max then return false; end if;
  insert into public.tienda_intentos (tipo, clave) values (p_tipo, p_clave);
  return true;
end $$;

-- El pedido con la forma que usan las pantallas
create or replace function public.pedido_json(p public.pedidos) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', p.id, 'num', p.num, 'ts', public.ms(p.ts),
    'cliente', jsonb_build_object('nombre', p.nombre, 'tel', p.tel, 'direccion', p.direccion, 'referencia', p.referencia, 'zona', p.zona, 'zonaNombre', p.zona_nombre, 'lat', p.lat, 'lng', p.lng),
    'items', p.items, 'subtotal', p.subtotal, 'envio', p.envio, 'total', p.total, 'pago', p.pago, 'estado', p.estado,
    'aceptado', public.ms(p.aceptado), 'prep', p.prep, 'cadete', p.cadete, 'historial', p.historial, 'venta', p.venta)
$$;

-- ---------- Lo que ve el público ----------

-- Productos activos, zonas y banners. Nunca costos, proveedores, mínimos, RUT ni productos dados de baja.
create or replace function public.tienda_catalogo() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'negocio', (select jsonb_build_object('nombre', nombre, 'rubro', rubro, 'direccion', direccion, 'barrio', barrio, 'horario', horario, 'telefono', telefono, 'whatsapp', whatsapp, 'instagram', instagram, 'mapa', mapa, 'lat', lat, 'lng', lng) from public.negocio where id = 1),
    'categorias', coalesce((select jsonb_agg(c.nombre order by c.orden, c.nombre) from public.categorias c where exists (select 1 from public.productos p where p.cat = c.nombre and p.activo)), '[]'::jsonb),
    'productos', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'cat', cat, 'unidad', unidad, 'precio', precio, 'oferta', oferta, 'mascota', mascota, 'destacado', destacado, 'foto', foto, 'activo', true, 'stock', greatest(stock, 0)) order by cat, nombre) from public.productos where activo), '[]'::jsonb),
    'zonas', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'costo', costo, 'minimo', minimo, 'gratisDesde', gratis_desde, 'lat', lat, 'lng', lng, 'activa', true) order by orden) from public.zonas where activa), '[]'::jsonb),
    'banners', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'titulo', titulo, 'texto', texto, 'boton', boton, 'cat', cat, 'href', href, 'tono', tono, 'activo', true) order by orden) from public.banners where activo), '[]'::jsonb),
    'pausada', (select pausada from public.tienda_config where id = 1))
$$;

-- p = {id, nombre, tel, direccion, referencia, zona, items:[{id, cant}], total}
-- Precios, envío y stock salen de la base. `total` es lo que vio el cliente: si cambió, se le avisa en vez de cobrarle otra cosa.
-- Devuelve {ok:true, pedido} o {ok:false, error, campos?}
create or replace function public.tienda_crear_pedido(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid; v_nom text := btrim(coalesce(p ->> 'nombre', '')); v_tel text := public.celular_uy(p ->> 'tel'); v_dir text := btrim(coalesce(p ->> 'direccion', ''));
  v_z public.zonas; v_neg public.negocio; v_ped public.pedidos; v_campos jsonb := '{}';
  v_it record; v_prod public.productos; v_c numeric; v_pu int; v_s int; v_sub int := 0; v_env int; v_num int; v_vnum int; v_venta uuid := gen_random_uuid(); v_items jsonb := '[]';
  v_h1 int; v_h2 int;
begin
  begin v_id := (p ->> 'id')::uuid; exception when others then v_id := null; end;
  if v_id is null then return jsonb_build_object('ok', false, 'error', 'No se pudo leer el pedido. Recargá la página.'); end if;
  -- reenvío del mismo pedido (se cortó internet justo al confirmar): se devuelve el guardado, solo a quien lo hizo
  select * into v_ped from public.pedidos where id = v_id;
  if found then
    if v_ped.tel = v_tel then return jsonb_build_object('ok', true, 'pedido', public.pedido_json(v_ped)); end if;
    return jsonb_build_object('ok', false, 'error', 'No se pudo leer el pedido. Recargá la página.');
  end if;

  if (select pausada from public.tienda_config where id = 1) then
    return jsonb_build_object('ok', false, 'error', 'En este momento no estamos tomando pedidos. Probá de nuevo en un rato.'); end if;
  if char_length(v_nom) not between 2 and 80 then v_campos := v_campos || '{"nombre":"Escribí tu nombre."}'; end if;
  if v_tel = '' then v_campos := v_campos || '{"tel":"Escribí un celular uruguayo, por ejemplo 099 123 456."}'; end if;
  if char_length(v_dir) not between 4 and 120 then v_campos := v_campos || '{"direccion":"Escribí la calle y el número."}'; end if;
  begin select * into v_z from public.zonas where id = nullif(p ->> 'zona', '')::uuid and activa; exception when others then v_z := null; end;
  if v_z.id is null then v_campos := v_campos || '{"zona":"Elegí tu zona."}'; end if;
  if v_campos <> '{}'::jsonb then return jsonb_build_object('ok', false, 'campos', v_campos, 'error', 'Revisá los datos marcados.'); end if;
  if jsonb_typeof(p -> 'items') is distinct from 'array' or jsonb_array_length(p -> 'items') = 0 then return jsonb_build_object('ok', false, 'error', 'El carrito está vacío.'); end if;
  if jsonb_array_length(p -> 'items') > 60 then return jsonb_build_object('ok', false, 'error', 'El pedido tiene demasiados productos distintos.'); end if;

  -- Los productos se bloquean en orden: dos pedidos a la vez no pueden llevarse la misma última unidad
  for v_it in select x ->> 'id' as id, sum((x ->> 'cant')::numeric) as cant from jsonb_array_elements(p -> 'items') x group by 1 order by 1 loop
    select * into v_prod from public.productos where id = v_it.id::uuid and activo for update;
    if not found then return jsonb_build_object('ok', false, 'cambio', true, 'error', 'Un producto del carrito ya no está disponible. Revisá el carrito.'); end if;
    v_c := case when v_prod.unidad = 'kg' then round(v_it.cant, 3) else round(v_it.cant) end;
    if v_c is null or not (v_c > 0) then return jsonb_build_object('ok', false, 'error', 'Revisá la cantidad de «' || v_prod.nombre || '».'); end if;
    if v_prod.stock < v_c then return jsonb_build_object('ok', false, 'cambio', true, 'error', '«' || v_prod.nombre || '» ya no tiene stock suficiente. Ajustá el carrito.'); end if;
    v_pu := public.precio_de(v_prod); v_s := (round(v_pu * v_c / 100) * 100)::int; v_sub := v_sub + v_s;
    v_items := v_items || jsonb_build_object('id', v_prod.id, 'nombre', v_prod.nombre, 'unidad', v_prod.unidad, 'cant', v_c, 'precio', v_pu, 'subtotal', v_s);
  end loop;
  if v_sub < v_z.minimo then return jsonb_build_object('ok', false, 'cambio', true, 'error', 'El pedido mínimo para ' || v_z.nombre || ' es ' || public.din(v_z.minimo) || '.'); end if;
  v_env := case when v_z.gratis_desde > 0 and v_sub >= v_z.gratis_desde then 0 else v_z.costo end;
  if nullif(p ->> 'total', '') is not null and (p ->> 'total')::numeric <> v_sub + v_env then
    return jsonb_build_object('ok', false, 'cambio', true, 'error', 'Cambió un precio mientras armabas el pedido. El total ahora es ' || public.din(v_sub + v_env) || '. Revisalo y confirmá de nuevo.'); end if;

  if not public.puede_intentar('pedido', public.huella_visita(), 10, interval '1 hour') or not public.puede_intentar('pedido-tel', v_tel, 5, interval '1 hour') then
    return jsonb_build_object('ok', false, 'error', 'Hiciste varios pedidos seguidos. Esperá un rato y probá de nuevo.'); end if;

  -- El punto del mapa se estima dentro de la zona: misma dirección, mismo punto
  select * into v_neg from public.negocio where id = 1;
  v_h1 := abs(hashtext(lower(v_dir)) % 1000); v_h2 := abs(hashtext('x' || lower(v_dir)) % 1000);
  perform set_config('lacucha.quien', 'Tienda web', true);
  perform pg_advisory_xact_lock(4311);
  v_num := nextval('public.pedido_numero')::int;
  v_vnum := greatest(nextval('public.venta_numero')::int, (select coalesce(max(num), 0) + 1 from public.ventas));

  insert into public.ventas (id, num, turno, cajero_id, cajero, total, web, envio) values (v_venta, v_vnum, null, null, 'Tienda web', v_sub + v_env, v_num, v_env);
  insert into public.pedidos (id, num, nombre, tel, direccion, referencia, zona, zona_nombre, lat, lng, items, subtotal, envio, total, pago, historial, venta)
  values (v_id, v_num, v_nom, v_tel, v_dir, left(btrim(coalesce(p ->> 'referencia', '')), 160), v_z.id, v_z.nombre,
          coalesce(v_z.lat, v_neg.lat) + (v_h1 / 1000.0 - .5) * .006, coalesce(v_z.lng, v_neg.lng) + (v_h2 / 1000.0 - .5) * .009,
          v_items, v_sub, v_env, v_sub + v_env, '{"medio":"mercadopago","estado":"pagado","muestra":true}',   -- PENDIENTE: cobro real
          jsonb_build_array(jsonb_build_object('estado', 'nuevo', 'ts', public.ms(now()), 'quien', 'Cliente')), v_venta) returning * into v_ped;
  for v_it in select * from jsonb_to_recordset(v_items) as t(id uuid, nombre text, cant numeric, precio int, subtotal int) loop
    insert into public.venta_items (venta, producto, nombre, cant, precio, subtotal, iva, costo) select v_venta, v_it.id, v_it.nombre, v_it.cant, v_it.precio, v_it.subtotal, iva, costo from public.productos where id = v_it.id;
    perform public.mover_stock(v_it.id, -v_it.cant, 'venta', 'Pedido web #' || v_num);
  end loop;
  insert into public.venta_pagos (venta, medio, monto) values (v_venta, 'web', v_sub + v_env);
  perform public.anotar('Entró el pedido web #' || v_num || ' (' || public.din(v_sub + v_env) || ')');
  return jsonb_build_object('ok', true, 'pedido', public.pedido_json(v_ped));
end $$;

-- Seguir un pedido: hace falta el número Y el celular. Cada celular o visita tiene un tope de búsquedas que no encuentran nada.
create or replace function public.tienda_pedido(p_num int, p_tel text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v public.pedidos; v_tel text := public.celular_uy(p_tel); v_h text := public.huella_visita();
begin
  if v_tel = '' or p_num is null then return null; end if;
  if (select count(*) from public.tienda_intentos where ts > now() - interval '1 hour' and ((tipo = 'busca' and clave = v_h) or (tipo = 'busca-tel' and clave = v_tel))) >= 20 then return null; end if;
  select * into v from public.pedidos where num = p_num and tel = v_tel;
  if not found then
    insert into public.tienda_intentos (tipo, clave) values ('busca', v_h), ('busca-tel', v_tel);
    return null;
  end if;
  return public.pedido_json(v);
end $$;

-- ---------- Lo que hace el panel (administración) ----------

create or replace function public.pedido_estado(p_id uuid, p_estado text, p_extra jsonb default '{}') returns void
language plpgsql security definer set search_path = public as $$
declare v public.pedidos; i record; v_mot text := btrim(coalesce(p_extra ->> 'motivo', '')); v_cad text := ''; v_h jsonb;
begin
  perform public.exigir_rol('admin');
  select * into v from public.pedidos where id = p_id for update;
  if not found then raise exception 'Pedido no encontrado.' using errcode = 'P0001'; end if;
  if v.estado = p_estado then return; end if;
  if v.estado = 'cancelado' then raise exception 'Este pedido ya está cancelado.' using errcode = 'P0001'; end if;
  if v.estado = 'entregado' and p_estado <> 'cancelado' then raise exception 'Este pedido ya está entregado.' using errcode = 'P0001'; end if;
  if p_estado not in ('preparando', 'en_camino', 'entregado', 'cancelado') then raise exception 'Estado inválido.' using errcode = 'P0001'; end if;
  v_h := jsonb_build_object('estado', p_estado, 'ts', public.ms(now()), 'quien', public.mi_nombre());
  if p_estado = 'cancelado' then
    if v_mot = '' then raise exception 'Elegí el motivo.' using errcode = 'P0001'; end if;
    v_h := v_h || jsonb_build_object('motivo', left(v_mot, 160));
    update public.ventas set estado = 'anulada', anulada_por = public.mi_nombre(), motivo = 'Pedido web cancelado: ' || left(v_mot, 160), actualizado = now() where id = v.venta and estado = 'ok';
    for i in select * from public.venta_items where venta = v.venta order by producto loop
      perform public.mover_stock(i.producto, i.cant, 'anulacion', 'Canceló pedido web #' || v.num);
    end loop;
  elsif p_estado = 'en_camino' then
    v_cad := left(coalesce(nullif(btrim(coalesce(p_extra ->> 'cadete', '')), ''), (select cadetes ->> 0 from public.tienda_config where id = 1), ''), 60);
    if v_cad <> '' then v_h := v_h || jsonb_build_object('cadete', v_cad); end if;
  end if;
  update public.pedidos set estado = p_estado, historial = historial || v_h,
         cadete = case when p_estado = 'en_camino' then v_cad else cadete end,
         aceptado = case when p_estado = 'preparando' then now() else aceptado end,
         prep = case when p_estado = 'preparando' then least(greatest(round(coalesce(nullif(p_extra ->> 'prep', '')::numeric, 25))::int, 5), 600) else prep end
   where id = p_id;
  perform public.anotar('Pedido web #' || v.num || ': ' || case p_estado when 'preparando' then 'Preparando' when 'en_camino' then 'En camino' when 'entregado' then 'Entregado' else 'Cancelado (' || v_mot || ')' end);
end $$;

create or replace function public.pedido_sumar_prep(p_id uuid, p_min int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin');
  update public.pedidos set prep = least(coalesce(prep, 25) + least(greatest(coalesce(p_min, 5), 1), 120), 600) where id = p_id and estado = 'preparando';
end $$;

create or replace function public.tienda_pausar(p_si boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin');
  update public.tienda_config set pausada = coalesce(p_si, false) where id = 1;
  perform public.anotar(case when p_si then 'Pausó los pedidos de la web' else 'Reanudó los pedidos de la web' end);
end $$;

create or replace function public.tienda_cadetes(p_lista jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin');
  update public.tienda_config set cadetes = coalesce((select jsonb_agg(left(btrim(x), 60)) from (select x from jsonb_array_elements_text(p_lista) x where btrim(x) <> '' limit 30) y), '[]'::jsonb) where id = 1;
end $$;

create or replace function public.guardar_zona(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; v_n text := btrim(coalesce(p ->> 'nombre', ''));
  v_c int := greatest(0, (round(coalesce((p ->> 'costo')::numeric, 0) / 100) * 100)::int); v_m int := greatest(0, (round(coalesce((p ->> 'minimo')::numeric, 0) / 100) * 100)::int); v_g int := greatest(0, (round(coalesce((p ->> 'gratisDesde')::numeric, 0) / 100) * 100)::int);
begin
  perform public.exigir_rol('admin');
  if char_length(v_n) not between 2 and 60 then raise exception 'Escribí el nombre de la zona.' using errcode = 'P0001'; end if;
  if v_id is null then
    insert into public.zonas (nombre, costo, minimo, gratis_desde, activa) values (v_n, v_c, v_m, v_g, coalesce((p ->> 'activa')::boolean, true)) returning id into v_id;
    perform public.anotar('Agregó la zona ' || v_n);
  else
    update public.zonas set nombre = v_n, costo = v_c, minimo = v_m, gratis_desde = v_g, activa = coalesce((p ->> 'activa')::boolean, activa) where id = v_id;
    if not found then raise exception 'Zona no encontrada.' using errcode = 'P0001'; end if;
    perform public.anotar('Actualizó la zona ' || v_n);
  end if;
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.borrar_zona(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_n text;
begin
  perform public.exigir_rol('admin');
  delete from public.zonas where id = p_id returning nombre into v_n;
  if v_n is not null then perform public.anotar('Eliminó la zona ' || v_n); end if;
end $$;

create or replace function public.guardar_banner(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; b public.banners; v_nuevo boolean := nullif(p ->> 'id', '') is null;
begin
  perform public.exigir_rol('admin');
  if not v_nuevo then select * into b from public.banners where id = v_id for update; if not found then raise exception 'Banner no encontrado.' using errcode = 'P0001'; end if; end if;
  b.titulo := btrim(coalesce(p ->> 'titulo', b.titulo, '')); b.texto := left(btrim(coalesce(p ->> 'texto', b.texto, '')), 160); b.boton := left(btrim(coalesce(p ->> 'boton', b.boton, 'Ver más')), 40);
  b.cat := btrim(coalesce(p ->> 'cat', b.cat, '')); b.href := btrim(coalesce(p ->> 'href', b.href, '')); b.tono := coalesce(p ->> 'tono', b.tono, 'productos'); b.activo := coalesce((p ->> 'activo')::boolean, b.activo, true);
  if char_length(b.titulo) not between 2 and 80 then raise exception 'Escribí el título del banner.' using errcode = 'P0001'; end if;
  if v_nuevo then
    insert into public.banners (titulo, texto, boton, cat, href, tono, activo) values (b.titulo, b.texto, b.boton, b.cat, b.href, b.tono, b.activo) returning id into v_id;
  else
    update public.banners set titulo = b.titulo, texto = b.texto, boton = b.boton, cat = b.cat, href = b.href, tono = b.tono, activo = b.activo where id = v_id;
  end if;
  perform public.anotar(case when v_nuevo then 'Agregó' else 'Actualizó' end || ' el banner «' || b.titulo || '»');
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.borrar_banner(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_t text;
begin
  perform public.exigir_rol('admin');
  delete from public.banners where id = p_id returning titulo into v_t;
  if v_t is not null then perform public.anotar('Eliminó el banner «' || v_t || '»'); end if;
end $$;

-- Pedidos, zonas, banners y clientes para el panel (se suma a snap_base). La caja no recibe datos de los clientes.
create or replace function public.snap_tienda() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_admin boolean := public.tiene_rol('admin');
begin
  return jsonb_build_object(
    'config', (select jsonb_build_object('pausada', pausada, 'cadetes', cadetes) from public.tienda_config where id = 1),
    'zonas', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'costo', costo, 'minimo', minimo, 'gratisDesde', gratis_desde, 'lat', lat, 'lng', lng, 'activa', activa) order by orden) from public.zonas), '[]'::jsonb),
    'banners', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'titulo', titulo, 'texto', texto, 'boton', boton, 'cat', cat, 'href', href, 'tono', tono, 'activo', activo) order by orden) from public.banners), '[]'::jsonb),
    'pedidos', case when v_admin then coalesce((select jsonb_agg(public.pedido_json(p) order by p.num) from public.pedidos p where p.ts >= now() - interval '35 days' or p.estado in ('nuevo', 'preparando', 'en_camino')), '[]'::jsonb) else '[]'::jsonb end,
    'clientesWeb', case when v_admin then coalesce((select jsonb_agg(to_jsonb(c)) from (
        select tel, count(*) filter (where estado <> 'cancelado') as pedidos, coalesce(sum(total) filter (where estado <> 'cancelado'), 0) as total, public.ms(max(ts)) as ultimo, public.ms(min(ts)) as primero,
               (array_agg(nombre order by ts desc))[1] as nombre, (array_agg(direccion order by ts desc))[1] as direccion, (array_agg(zona_nombre order by ts desc))[1] as zona
          from public.pedidos group by tel) c), '[]'::jsonb) else '[]'::jsonb end);
end $$;

-- ---------- Permisos: solo personas con sesión, y solo las funciones públicas ----------

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.mi_perfil(), public.snap_base(), public.snap_ventas(bigint, int),
  public.abrir_caja(int), public.egreso_caja(text, int, uuid, bigint), public.cerrar_caja(int),
  public.crear_venta(jsonb), public.anular_venta(uuid, text),
  public.guardar_producto(jsonb), public.activar_producto(uuid, boolean), public.ajustar_stock(uuid, numeric, text),
  public.registrar_codigo(text, bigint), public.descartar_codigo(text),
  public.guardar_deudor(jsonb), public.cobrar_deuda(jsonb), public.marcar_aviso(bigint, text, text),
  public.guardar_proveedor(jsonb), public.guardar_compra(jsonb), public.recibir_compra(uuid), public.pagar_compra(uuid),
  public.guardar_usuario(jsonb), public.marcar_asistencia(), public.guardar_negocio(jsonb),
  public.pedido_estado(uuid, text, jsonb), public.pedido_sumar_prep(uuid, int), public.tienda_pausar(boolean), public.tienda_cadetes(jsonb),
  public.guardar_zona(jsonb), public.borrar_zona(uuid), public.guardar_banner(jsonb), public.borrar_banner(uuid)
  to authenticated;
-- La tienda, sin cuenta: ver, pedir y seguir el propio pedido
grant execute on function public.tienda_catalogo(), public.tienda_crear_pedido(jsonb), public.tienda_pedido(int, text) to anon, authenticated;

-- Latido: una consulta mínima y pública (solo devuelve la hora) que usa la tarea de respaldos
-- para que Supabase vea actividad y no pause el proyecto. No lee ningún dato del negocio.
create or replace function public.latido() returns timestamptz
language sql stable as $$ select now() $$;
grant execute on function public.latido() to anon, authenticated;
grant execute on function public.servicio_aviso(text, bigint), public.servicio_resultado(text, bigint, text, text) to anon, authenticated;
grant execute on function public.asistente_consulta(text, text, timestamptz, timestamptz), public.asistente_producto(text, text, text) to anon, authenticated;
grant execute on function public.servicio_evento(text, bigint), public.servicio_evento_hecho(text, bigint), public.asistente_visto(text, text) to anon, authenticated;
grant execute on function public.asistente_estado(), public.asistente_agregar(text, text), public.asistente_quitar(text) to authenticated;

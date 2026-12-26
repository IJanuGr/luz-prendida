-- Avisos de la cámara. Diseño: docs/superpowers/specs/2026-12-26-avisos-de-camara-design.md

create table personas (
  id uuid primary key default gen_random_uuid(),
  -- Solo el nombre de pila: es lo único que sale en un mensaje.
  nombre text not null check (nombre <> '' and length(nombre) <= 40),
  -- El número de emergencias de donde vive. Cambia según la ciudad: hay que cargarlo, no se supone.
  emergencias text not null check (emergencias ~ '^[0-9]{3,15}$')
);

-- A quién le suena, en el orden que puso la familia.
create table contactos (
  id uuid primary key default gen_random_uuid(),
  persona_id uuid not null references personas on delete cascade,
  nombre text not null check (nombre <> '' and length(nombre) <= 40),
  telefono text not null check (telefono ~ '^[0-9]{8,15}$'),
  orden smallint not null,
  -- Lo decide la persona mayor. Sin su permiso, no lo ve.
  ve_clip boolean not null default false,
  unique (persona_id, orden)
);

create table camaras (
  id uuid primary key default gen_random_uuid(),
  persona_id uuid not null references personas on delete cascade,
  -- Baño y dormitorio no están en la lista a propósito.
  lugar text not null check (lugar in ('cocina', 'living', 'comedor', 'pasillo', 'entrada')),
  -- El día en que la persona mayor dijo que sí.
  permiso_desde date not null,
  ultimo_latido timestamptz not null default now(),
  muda_desde timestamptz
);
create index on camaras (persona_id);

create table alarmas (
  id uuid primary key default gen_random_uuid(),
  persona_id uuid not null references personas on delete cascade,
  empezo timestamptz not null,
  -- Lo que devuelve src/alarma. Lo lee y lo escribe solo src/servidor/alarmas.ts.
  estado jsonb not null,
  abierta boolean not null generated always as (estado ->> 'paso' <> 'cerrada') stored
);
create unique index una_alarma_abierta on alarmas (persona_id) where abierta;

create table detecciones (
  id uuid primary key default gen_random_uuid(),
  -- Una cámara con clips guardados no se puede borrar: primero se borran los clips.
  camara_id uuid not null references camaras,
  -- El id que le puso la cámara o su nube. El mismo aviso repetido no entra dos veces.
  evento text not null check (evento <> '' and length(evento) <= 200),
  alarma_id uuid not null references alarmas on delete cascade,
  vista_a timestamptz not null,
  recibida_a timestamptz not null,
  clip text not null default 'esperando' check (clip in ('esperando', 'listo', 'borrado')),
  unique (camara_id, evento)
);
create index on detecciones (alarma_id);
create index on detecciones (recibida_a) where clip <> 'borrado';

-- Quién abrió cada clip. Queda aunque después saquen a esa persona de la lista: por eso guarda el nombre.
create table clips_vistos (
  deteccion_id uuid not null references detecciones on delete cascade,
  contacto_id uuid not null,
  nombre text not null,
  a timestamptz not null
);

-- Los mensajes que hay que mandar. Se guardan en la misma transacción que el estado de la alarma.
create table avisos (
  id uuid primary key default gen_random_uuid(),
  persona_id uuid not null references personas on delete cascade,
  alarma_id uuid references alarmas on delete cascade,
  -- El id de un contacto, o 'coordinacion'.
  para text not null,
  tipo text not null,
  -- De quién habla el mensaje: quién la tomó o quién la cerró.
  quien text,
  -- La hora que dice el mensaje.
  hora timestamptz not null,
  creado timestamptz not null,
  proximo timestamptz not null,
  intentos integer not null default 0,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'entregado', 'no_hace_falta', 'fallo'))
);
create index on avisos (proximo) where estado = 'pendiente';
create index on avisos (alarma_id);

-- Una sola fila: cuándo dio la última vuelta el reloj.
create table reloj (
  unico boolean primary key default true check (unico),
  ultima timestamptz not null,
  -- Desde cuándo anda sin cortes. Recién arrancado, no puede decir que una cámara está muda.
  desde timestamptz not null
);

-- Supabase le muestra estas tablas a cualquiera que tenga la llave pública.
-- Con esto y sin ninguna regla, nadie lee ni escribe nada desde afuera: solo el servidor.
-- Las reglas para que cada familia vea lo suyo van con la tarea 2.
alter table personas enable row level security;
alter table contactos enable row level security;
alter table camaras enable row level security;
alter table alarmas enable row level security;
alter table detecciones enable row level security;
alter table clips_vistos enable row level security;
alter table avisos enable row level security;
alter table reloj enable row level security;

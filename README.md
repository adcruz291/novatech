# NovaTech — E-commerce con microservicios

[![CI - Contenedores y red Podman](https://github.com/adcruz291/novatech/actions/workflows/ci.yml/badge.svg)](https://github.com/adcruz291/novatech/actions/workflows/ci.yml)

Tienda de tecnología de demostración construida con **NestJS**, **PostgreSQL**,
**MongoDB**, **Next.js** y orquestada con **Podman Compose**.

Incluye autenticación JWT con roles, catálogo con imágenes, registro de ventas
con descuento de stock y documentación completa de la red de contenedores y los
pools de conexión.

> ¿Eres un agente de IA o vienes de otro sistema operativo? Empieza por
> [`AGENTS.md`](AGENTS.md): tiene los requisitos y comandos para Linux, macOS y
> Windows (WSL2).

---

## Arquitectura

```text
                    Navegador
                http://localhost:3000
                          │
                          ▼
┌───────────────────────────────────────────────────────────────┐
│ Red Podman: ecommerce-net (bridge)                            │
│                                                               │
│  frontend :3000 ─── fetch SSR ───► ms-catalog :3002           │
│      │                                  │                     │
│      │ login (navegador)                │                     │
│      ▼                                  ▼                     │
│  ms-auth :3001 ──────────► auth-db :5432                      │
│                          (PostgreSQL)                         │
│                                                               │
│                       catalog-db :27017 (MongoDB) ◄───────────┘
└───────────────────────────────────────────────────────────────┘
```

- La comunicación interna usa **nombres de servicio** (`auth-db`, `ms-catalog`),
  resueltos por el DNS de la red de Podman.
- Los puertos publicados (`ports`) solo sirven para acceder desde el host o la LAN.
- Detalle completo en [`docs/redes-containerfiles-y-pools.md`](docs/redes-containerfiles-y-pools.md).

## Servicios

| Servicio | Tecnología | Puerto host | Descripción |
|----------|-----------|-------------|-------------|
| `frontend` | Next.js 16 + Tailwind 4 | `3000` | Tienda, login y flujo de compra |
| `ms-auth` | NestJS + TypeORM | `3001` | Registro, login y JWT |
| `ms-catalog` | NestJS + Mongoose | `3002` | Productos y ventas |
| `auth-db` | PostgreSQL 16 | `5432` | Base de usuarios |
| `catalog-db` | MongoDB 7 | `27017` | Catálogo y ventas |

## Requisitos

- Podman 5 o superior
- `podman-compose` 1.6 o superior
- ~4 GB de RAM libres
- Puertos `3000`, `3001`, `3002`, `5432` y `27017` disponibles

## Arranque rápido

```bash
git clone <URL_DEL_REPOSITORIO> novatech
cd novatech

cp .env.example .env
podman-compose up -d --build

# Poblar usuarios, productos y reiniciar ventas
./scripts/seed.sh
```

Verificar estado:

```bash
podman-compose ps
```

Todos los servicios deben aparecer como `healthy`.

### URLs

| Recurso | URL |
|---------|-----|
| Tienda | http://localhost:3000 |
| Login | http://localhost:3000/login |
| API de catálogo | http://localhost:3002/products |
| Health de auth | http://localhost:3001/health |
| Health de catálogo | http://localhost:3002/health |

## Credenciales de demo

| Rol | Email | Password |
|-----|-------|----------|
| `ADMIN` | `admin@novatech.com` | `Admin123!` |
| `CLIENT` | `demo@example.com` | `secreto123` |
| `CLIENT` | `maria.lopez@example.com` | `Maria123!` |
| `CLIENT` | `carlos.ruiz@example.com` | `Carlos123!` |
| `CLIENT` | `ana.torres@example.com` | `Ana12345!` |

## Flujo de compra

1. Abrir `http://localhost:3000`.
2. Pulsar **Comprar** en un producto.
3. Sin sesión, el sistema redirige a `/login?next=%2F%23catalogo`.
4. Iniciar sesión y pulsar **Continuar** para volver al catálogo.
5. Pulsar **Comprar**: se registra la venta en `ms-catalog`, se descuenta el
   stock y se muestra el timbrado simulado.
6. El header muestra el usuario, su rol y el botón **Salir**.

Si `ms-catalog` no responde, la home muestra un catálogo de respaldo con aviso.

## Configuración

Toda la configuración se toma de `.env` (ver `.env.example`).

### Puertos y credenciales

| Variable | Default | Uso |
|----------|---------|-----|
| `FRONTEND_PORT` | `3000` | Puerto público de la tienda |
| `AUTH_PORT` | `3001` | Puerto público de `ms-auth` |
| `CATALOG_PORT` | `3002` | Puerto público de `ms-catalog` |
| `POSTGRES_PORT` | `5432` | Puerto público de PostgreSQL |
| `MONGO_PORT` | `27017` | Puerto público de MongoDB |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | `ecommerce_auth` / `ecommerce` / `ecommerce_pass` | Credenciales de PostgreSQL |
| `MONGO_DB` / `MONGO_USER` / `MONGO_PASSWORD` | `ecommerce_catalog` / `ecommerce` / `ecommerce_pass` | Credenciales de MongoDB |
| `JWT_SECRET` | `dev_jwt_secret_change_me` | Firma de los tokens |
| `JWT_EXPIRES_IN_SECONDS` | `3600` | Vida del access token |
| `CORS_ORIGIN` | `http://localhost:3000` | Origen permitido por los backends |
| `DB_SYNC` | `true` | Sincronización automática de TypeORM |

### Pools de conexión

Cada microservicio abre su propio pool dentro del contenedor:

| Servicio | Variables | Default |
|----------|-----------|---------|
| `ms-auth` (TypeORM/`pg`) | `DB_POOL_MAX`, `DB_POOL_MIN`, `DB_POOL_IDLE_TIMEOUT_MS`, `DB_POOL_CONNECTION_TIMEOUT_MS` | `10`, `0`, `30000`, `5000` |
| `ms-catalog` (Mongoose) | `MONGO_POOL_MAX`, `MONGO_POOL_MIN`, `MONGO_SERVER_SELECTION_TIMEOUT_MS`, `MONGO_CONNECT_TIMEOUT_MS`, `MONGO_WAIT_QUEUE_TIMEOUT_MS` | `20`, `0`, `5000`, `10000`, `10000` |

Dimensionamiento, diagnóstico y buenas prácticas:
[`docs/redes-containerfiles-y-pools.md`](docs/redes-containerfiles-y-pools.md#5-pools-de-conexión-dentro-de-los-contenedores).

### Variables del frontend

`NEXT_PUBLIC_*` se incrustan en el bundle del navegador **en tiempo de build**.
Si cambias el host o la IP, hay que reconstruir la imagen:

```bash
NEXT_PUBLIC_AUTH_API_URL=http://10.4.42.160:3001 \
NEXT_PUBLIC_CATALOG_API_URL=http://10.4.42.160:3002 \
podman-compose build frontend
```

`CATALOG_API_URL` es de runtime y Compose la fija a `http://ms-catalog:3002`
para las peticiones del servidor de Next.js.

## Documentación

| Documento | Contenido |
|-----------|-----------|
| [`AGENTS.md`](AGENTS.md) | Guía para agentes de IA: requisitos y arranque en Linux, macOS y Windows (WSL2), problemas frecuentes y reglas del proyecto. |
| [`docs/redes-containerfiles-y-pools.md`](docs/redes-containerfiles-y-pools.md) | Comunicación entre contenedores, red propia de Podman, DNS interno, `Containerfile`/`Dockerfile`, `EXPOSE` vs `ports`, acceso desde la LAN y pools de TypeORM/Mongoose con diagnóstico. |
| [`docs/plan-admin.md`](docs/plan-admin.md) | Plan del CRUD y dashboard de administración: guards por rol, productos, ventas, KPIs y usuarios. |

## Estructura

```text
.
├── frontend/                            # Next.js (App Router)
│   ├── public/products/                 # Imágenes de productos
│   └── src/
├── ms-auth/                             # NestJS + PostgreSQL
│   └── src/
├── ms-catalog/                          # NestJS + MongoDB
│   └── src/
├── docs/
│   ├── README.md                        # Índice de documentación
│   ├── redes-containerfiles-y-pools.md  # Red, Containerfiles y pools
│   └── plan-admin.md                    # Plan de administración
├── scripts/seed.sh                      # Ejecuta ambos seeders
├── podman-compose.yml                   # Servicios, red y healthchecks
├── AGENTS.md                            # Guía de arranque por SO para agentes
├── .env.example
└── README.md
```

## Comandos útiles

```bash
# Logs
podman-compose logs -f ms-auth
podman-compose logs -f ms-catalog

# Reiniciar un servicio
podman-compose restart ms-catalog

# Volver a sembrar datos
./scripts/seed.sh

# Detener sin borrar datos
podman-compose down

# Detener y borrar volúmenes (pierde datos)
podman-compose down -v
```

## Solución de problemas

| Síntoma | Causa | Solución |
|---------|-------|----------|
| `ENOTFOUND auth-db` | Contenedor fuera de la red | Verificar `networks: [ecommerce-net]` |
| `ECONNREFUSED` al arrancar | La base aún no está lista | Esperar el healthcheck (`service_healthy`) |
| `remaining connection slots reserved` | Pools > `max_connections` | Bajar `DB_POOL_MAX` |
| La tienda carga sin productos | `ms-catalog` caído | `podman-compose logs ms-catalog` |
| Login falla desde otra PC | `CORS_ORIGIN` o `NEXT_PUBLIC_*` con `localhost` | Reconstruir con la IP real del servidor |
| `container name already in use` | Contenedor previo con el mismo nombre | `podman rm -f <contenedor>` y volver a levantar |

## Estado del proyecto

- [x] Orquestación con Podman Compose y red dedicada
- [x] Autenticación JWT con roles `ADMIN` / `CLIENT`
- [x] Catálogo con imágenes, ventas y descuento de stock
- [x] Seeders de usuarios y productos
- [x] Pools de conexión parametrizados y documentados
- [ ] CRUD y dashboard de administración — planificado en [`docs/plan-admin.md`](docs/plan-admin.md)
- [ ] CI/CD con GitHub Actions + Fly.io — pendiente

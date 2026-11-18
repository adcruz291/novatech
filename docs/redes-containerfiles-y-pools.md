# Redes, Containerfiles y pools de conexión

Guía práctica del monorepo NovaTech. Explica cómo se comunican los contenedores,
cómo funciona la red de Podman y cómo dimensionar los pools de conexión que viven
dentro de cada microservicio.

---

## 1. Modelo mental: quién hace qué

| Pieza | Responsabilidad |
|-------|-----------------|
| **Containerfile / Dockerfile** | Construir la imagen: dependencias, build, usuario, comando y `EXPOSE`. **No crea redes ni publica puertos.** |
| **Red de Podman** | Permitir que los contenedores se resuelvan por nombre y se comuniquen. |
| **Podman Compose** | Crear la red, arrancar contenedores, inyectar variables, publicar puertos y ordenar el arranque con healthchecks. |
| **Configuración de la app** | Decidir a qué host/puerto conectarse y cuántas conexiones abrir en su pool. |

La comunicación no se configura en el Containerfile. Se configura en la red y en
las variables de entorno que recibe el contenedor al ejecutarse.

---

## 2. Topología actual

```text
                         Navegador (host)
                    http://localhost:3000
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│ Red Podman: ecommerce-net (bridge)                          │
│                                                             │
│  frontend :3000 ─── server-side fetch ──► ms-catalog :3002  │
│      │                                        │             │
│      │ (login desde el navegador)             │             │
│      ▼                                        ▼             │
│  ms-auth :3001 ───────► auth-db :5432     catalog-db :27017 │
│                        (PostgreSQL)        (MongoDB)        │
└─────────────────────────────────────────────────────────────┘
```

- Las URLs internas usan **nombres de servicio**: `auth-db`, `catalog-db`,
  `ms-auth`, `ms-catalog`.
- Los puertos publicados (`ports`) solo son para el host/navegador.
- PostgreSQL y MongoDB se publican hoy para depuración; en producción no deben
  exponerse.

---

## 3. La red propia de Podman

### 3.1 Definición en Compose

El proyecto ya declara una red explícita:

```yaml
networks:
  ecommerce-net:
    name: ecommerce-net   # nombre fijo, sin prefijo del proyecto
    driver: bridge
```

Cada servicio se conecta con:

```yaml
services:
  ms-auth:
    networks:
      - ecommerce-net
```

Al tener un `name` fijo, todos los contenedores del proyecto comparten
`ecommerce-net` aunque cambie el nombre del proyecto Compose.

### 3.2 DNS interno

Podman incluye DNS para redes definidas por el usuario. Los contenedores se
resuelven por:

- **Nombre del servicio** en Compose (`auth-db`, `ms-catalog`). **Recomendado**:
  es estable aunque cambie `container_name`.
- **`container_name`** (`ecommerce-ms-auth`), también resoluble, pero acoplado al
  nombre exacto.
- **Alias** (`aliases: [catalog]`) si se necesita otro nombre.

Comprobación desde dentro de un contenedor:

```bash
podman exec ecommerce-ms-auth getent hosts auth-db
podman exec ecommerce-ms-catalog getent hosts catalog-db
```

### 3.3 `EXPOSE` no publica puertos

```dockerfile
EXPOSE 3001
```

`EXPOSE` es documentación de la imagen y permite `podman run -P` (mapeo
aleatorio). Para que el host acceda se necesita `ports` en Compose o `-p` en
`podman run`:

```yaml
ports:
  - "${AUTH_PORT:-3001}:3001"   # host:contenedor
```

Dentro de la red, los contenedores se comunican por el **puerto del contenedor**
(`3001`, `3002`, `5432`, `27017`), no por el puerto del host.

### 3.4 Orden de arranque

`depends_on` no espera a que la base esté lista; solo al contenedor. Por eso se
usa el healthcheck:

```yaml
depends_on:
  auth-db:
    condition: service_healthy
```

El healthcheck de PostgreSQL usa `pg_isready` y el de MongoDB usa
`db.adminCommand('ping')`. Un microservicio solo arranca cuando la base responde.

### 3.5 Crear la red manualmente (sin Compose)

```bash
podman network create ecommerce-net

podman run -d --name auth-db --network ecommerce-net \
  -e POSTGRES_DB=ecommerce_auth \
  -e POSTGRES_USER=ecommerce \
  -e POSTGRES_PASSWORD=ecommerce_pass \
  -v auth-db-data:/var/lib/postgresql/data \
  docker.io/library/postgres:16-alpine

podman run -d --name ms-auth --network ecommerce-net \
  -e DB_HOST=auth-db -e DB_PORT=5432 \
  -e DB_USER=ecommerce -e DB_PASSWORD=ecommerce_pass \
  -e DB_NAME=ecommerce_auth -e JWT_SECRET=dev_jwt_secret_change_me \
  -p 3001:3001 ms-auth:latest
```

Con `--name auth-db` y `--network ecommerce-net`, el DNS interno resuelve
`auth-db` sin configuración adicional.

### 3.6 Rootless y acceso desde el host

- Podman rootless usa `pasta` o `slirp4netns`; la red bridge interna funciona
  igual.
- Para llegar al host desde un contenedor: `host.containers.internal`
  (en Docker sería `host.docker.internal`; Compose puede añadir el alias).
- Los puertos publicados se enlazan a `0.0.0.0`; si el firewall bloquea, otro
  equipo de la LAN no podrá entrar aunque el puerto esté publicado.

### 3.7 Acceso desde otra computadora

Hay dos escenarios distintos:

**A. La otra computadora ejecuta su propio stack (recomendado para probar el repo)**

```bash
git clone <repo>
cd proyecto
cp .env.example .env
podman-compose up -d --build
```

Todo queda en su `localhost` y las URLs actuales funcionan sin cambios.

**B. La otra computadora solo abre el navegador contra este servidor**

El navegador ejecuta el JavaScript en **su** máquina. Si el bundle se construyó
con `NEXT_PUBLIC_AUTH_API_URL=http://localhost:3001`, `localhost` apuntará a la
computadora del visitante, no al servidor. Para este caso:

```bash
# Reconstruir el frontend con la IP o dominio real del servidor
NEXT_PUBLIC_AUTH_API_URL=http://10.4.42.160:3001 \
NEXT_PUBLIC_CATALOG_API_URL=http://10.4.42.160:3002 \
podman-compose build frontend

# Permitir ese origen en ambos backends
CORS_ORIGIN=http://10.4.42.160:3000 podman-compose up -d
```

Mejor aún: publicar solo el frontend y poner un **reverse proxy** (Caddy, Nginx
o Traefik) que enrute `/api/auth` y `/api/catalog` al mismo origen. Así no se
exponen los microservicios ni se necesita CORS entre hosts.

---

## 4. Containerfiles: qué configurar y qué no

Podman acepta `Containerfile` y `Dockerfile`. En este repo se usa `Dockerfile`
por compatibilidad con Compose. Se puede renombrar y apuntar:

```yaml
build:
  context: ./ms-auth
  dockerfile: Containerfile
```

### 4.1 Reglas para que la comunicación funcione

1. **Escuchar en `0.0.0.0`**, no en `127.0.0.1`. Si la app escucha solo en
   loopback, el puerto publicado no responde desde fuera del contenedor.

   ```ts
   await app.listen(Number(process.env.PORT ?? 3001), '0.0.0.0');
   ```

2. **No hornear hostnames internos en la imagen.** El mismo artefacto debe
   funcionar con `auth-db`, `localhost` o un host gestionado. Usar variables de
   entorno en tiempo de ejecución.

3. **`EXPOSE` solo documenta.** Publicar es tarea de Compose.

4. **No usar `localhost` para hablar con otro contenedor.** `localhost` dentro
   de `ms-auth` es `ms-auth`, no `auth-db`.

5. **Variables `NEXT_PUBLIC_*` son de build.** Next.js las incrusta en el bundle
   del navegador. No se pueden cambiar reiniciando el contenedor; hay que
   reconstruir la imagen. Las variables de servidor (`CATALOG_API_URL`) sí son de
   runtime.

6. **Usuario no root y healthcheck**:

   ```dockerfile
   USER node
   EXPOSE 3001
   CMD ["node", "dist/main.js"]
   ```

7. **Apagado ordenado**: `app.enableShutdownHooks()` permite cerrar el pool y
   las conexiones al recibir `SIGTERM`, evitando conexiones colgadas en la base.

### 4.2 Ejemplo de Containerfile (ms-auth)

```dockerfile
FROM docker.io/library/node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

FROM docker.io/library/node:22-alpine AS production
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3001
CMD ["node", "dist/main.js"]
```

El Containerfile **no** declara la red: la red se pasa al ejecutar:

```bash
podman run --network ecommerce-net ...
```

### 4.3 Variables que conectan cada servicio

| Servicio | Variable | Valor dentro de Compose |
|----------|----------|--------------------------|
| `ms-auth` | `DB_HOST` | `auth-db` |
| `ms-auth` | `DB_PORT` | `5432` |
| `ms-catalog` | `MONGO_HOST` | `catalog-db` |
| `ms-catalog` | `MONGO_PORT` | `27017` |
| `ms-catalog` | `MONGO_DB` | `ecommerce_catalog` |
| `frontend` (servidor) | `CATALOG_API_URL` | `http://ms-catalog:3002` |
| Navegador | `NEXT_PUBLIC_AUTH_API_URL` | `http://localhost:3001` |
| Navegador | `NEXT_PUBLIC_CATALOG_API_URL` | `http://localhost:3002` |

---

## 5. Pools de conexión dentro de los contenedores

Un pool es un conjunto de conexiones reutilizables que el proceso mantiene
abiertas. **Cada proceso/contenedor/replica tiene su propio pool.** Si se
escalan réplicas, las conexiones totales se multiplican.

### 5.1 `ms-auth`: TypeORM + driver `pg`

Configuración actual en `ms-auth/src/app.module.ts`:

```ts
extra: {
  max: Number(config.get('DB_POOL_MAX', '10')),
  min: Number(config.get('DB_POOL_MIN', '0')),
  idleTimeoutMillis: Number(config.get('DB_POOL_IDLE_TIMEOUT_MS', '30000')),
  connectionTimeoutMillis: Number(config.get('DB_POOL_CONNECTION_TIMEOUT_MS', '5000')),
}
```

| Variable | Default | Significado |
|----------|---------|-------------|
| `DB_POOL_MAX` | `10` | Máximo de conexiones simultáneas del pool |
| `DB_POOL_MIN` | `0` | Conexiones mínimas mantenidas |
| `DB_POOL_IDLE_TIMEOUT_MS` | `30000` | Cierra conexiones inactivas tras 30 s |
| `DB_POOL_CONNECTION_TIMEOUT_MS` | `5000` | Falla si no consigue conexión en 5 s |

`extra` se pasa directamente al `Pool` de `pg`. Si no se configura, `pg` usa
`max: 10`, `idleTimeoutMillis: 10000` y sin timeout de conexión.

**Dimensionamiento con PostgreSQL:**

```text
conexiones_totales = réplicas_ms_auth × DB_POOL_MAX
                   + conexiones de administración/migraciones
                   + margen (20–30 %)
conexiones_totales < max_connections
```

Por defecto PostgreSQL 16 permite `max_connections = 100`. Un `DB_POOL_MAX=10`
con una réplica deja margen de sobra. Si se levantan 5 réplicas:

```text
5 × 10 = 50 conexiones + margen → correcto con max_connections=100
```

Cambiar el límite del servidor (Compose):

```yaml
auth-db:
  command: ["postgres", "-c", "max_connections=150"]
```

**Diagnóstico del pool:**

```bash
podman exec ecommerce-auth-db psql -U ecommerce -d ecommerce_auth \
  -c "SHOW max_connections;"

podman exec ecommerce-auth-db psql -U ecommerce -d ecommerce_auth \
  -c "SELECT state, count(*) FROM pg_stat_activity
      WHERE datname = 'ecommerce_auth' GROUP BY state;"
```

### 5.2 `ms-catalog`: Mongoose + driver de MongoDB

Configuración actual en `ms-catalog/src/app.module.ts`:

```ts
useFactory: (config) => ({
  uri: buildMongoUri(config),
  maxPoolSize: Number(config.get('MONGO_POOL_MAX', '20')),
  minPoolSize: Number(config.get('MONGO_POOL_MIN', '0')),
  serverSelectionTimeoutMS: Number(
    config.get('MONGO_SERVER_SELECTION_TIMEOUT_MS', '5000'),
  ),
  connectTimeoutMS: Number(config.get('MONGO_CONNECT_TIMEOUT_MS', '10000')),
  waitQueueTimeoutMS: Number(
    config.get('MONGO_WAIT_QUEUE_TIMEOUT_MS', '10000'),
  ),
})
```

| Variable | Default | Significado |
|----------|---------|-------------|
| `MONGO_POOL_MAX` | `20` | Conexiones máximas del pool |
| `MONGO_POOL_MIN` | `0` | Conexiones mínimas mantenidas |
| `MONGO_SERVER_SELECTION_TIMEOUT_MS` | `5000` | Tiempo para elegir un servidor disponible |
| `MONGO_CONNECT_TIMEOUT_MS` | `10000` | Timeout de conexión TCP |
| `MONGO_WAIT_QUEUE_TIMEOUT_MS` | `10000` | Tiempo máximo esperando una conexión libre del pool |

El driver de MongoDB usa `maxPoolSize: 100` por defecto; aquí se baja a 20
porque el tráfico de demo no necesita más y así se evita consumir conexiones.
`waitQueueTimeoutMS` hace que una petición falle rápido si el pool está saturado,
en lugar de esperar indefinidamente.

**Diagnóstico:**

```bash
podman exec ecommerce-catalog-db mongosh --quiet \
  -u ecommerce -p ecommerce_pass --authenticationDatabase admin \
  --eval 'db.serverStatus().connections'
```

### 5.3 `frontend`: no tiene pool de base de datos

- El navegador usa el pool HTTP de su propio motor (keep-alive).
- El servidor de Next.js usa `fetch` (undici) con su propio pool de conexiones
  HTTP hacia `ms-catalog`.
- No se debe confundir con un pool de BD: no hay conexiones persistentes a
  PostgreSQL/Mongo desde el frontend.

Si en el futuro se necesita limitar concurrencia, se puede configurar un
`undici.Agent` con `connections` y usarlo como dispatcher.

### 5.4 Ciclo de vida y buenas prácticas

1. **Un pool por proceso.** No compartir un pool entre contenedores.
2. **Reutilizar el pool.** No crear un `Pool`/`MongoClient` por petición.
3. **Cerrar al apagar.** `app.enableShutdownHooks()` ya está activo en ambos
   microservicios; Nest cierra TypeORM/Mongoose al recibir `SIGTERM`.
4. **Healthcheck ligero.** `/health` no consulta la base para no abrir
   conexiones extra en cada chequeo.
5. **Timeouts finitos.** Evitar esperas infinitas: `connectionTimeoutMillis` y
   `serverSelectionTimeoutMS` están en 5 s.
6. **No usar `synchronize: true` en producción.** Cambiar `DB_SYNC=false` y usar
   migraciones.
7. **Ajustar por carga real**, no por intuición. Empezar con valores bajos y
   medir conexiones activas y latencia.

### 5.5 Errores típicos

| Síntoma | Causa probable | Solución |
|---------|----------------|----------|
| `ENOTFOUND auth-db` | Contenedor fuera de la red o nombre mal escrito | `--network ecommerce-net` y usar el nombre del servicio |
| `ECONNREFUSED` | La base aún no acepta conexiones | `depends_on: service_healthy` + reintentos |
| `remaining connection slots reserved` | Pool total > `max_connections` | Bajar `DB_POOL_MAX` o subir `max_connections` |
| Peticiones lentas y luego timeout | Pool agotado | Revisar queries lentas, subir pool con cuidado |
| `MongooseServerSelectionError` | Mongo no resuelve o no está listo | Healthcheck, `MONGO_HOST`, timeouts |
| `localhost` funciona en el host pero no en el contenedor | Se usó `localhost` en vez del servicio | Usar `auth-db`/`catalog-db` |

---

## 6. Diagnóstico rápido de red

```bash
# Redes y contenedores conectados
podman network ls
podman network inspect ecommerce-net

# DNS interno
podman exec ecommerce-ms-auth getent hosts auth-db
podman exec ecommerce-ms-catalog getent hosts catalog-db

# Conectividad HTTP interna
podman exec ecommerce-frontend \
  node -e "fetch('http://ms-catalog:3002/products').then(r=>console.log(r.status))"

# Puertos publicados
podman port ecommerce-ms-auth
podman port ecommerce-ms-catalog

# Logs
podman logs --tail 50 ecommerce-ms-auth
podman logs --tail 50 ecommerce-ms-catalog
```

---

## 7. Checklist para añadir un nuevo servicio

- [ ] El servicio se conecta a `ecommerce-net`.
- [ ] La app escucha en `0.0.0.0`.
- [ ] Las URLs internas usan nombres de servicio, no `localhost`.
- [ ] El Containerfile no contiene credenciales ni hostnames de entorno.
- [ ] `EXPOSE` coincide con el puerto real; `ports` solo si el host lo necesita.
- [ ] `depends_on` + healthcheck para las dependencias.
- [ ] Variables de pool configuradas y justificadas.
- [ ] `SIGTERM` cierra el pool (`enableShutdownHooks`).
- [ ] Healthcheck sin consultas pesadas.
- [ ] Prueba de resolución DNS y conectividad desde dentro de la red.

---

## Referencias del proyecto

- `podman-compose.yml` — red, puertos, healthchecks y variables.
- `ms-auth/src/app.module.ts` — pool PostgreSQL.
- `ms-catalog/src/app.module.ts` — pool MongoDB y URI.
- `frontend/src/lib/api.ts` — URLs internas y públicas.
- `docs/plan-admin.md` — siguiente fase funcional.

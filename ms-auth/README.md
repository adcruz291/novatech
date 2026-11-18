# ms-auth

Microservicio de autenticación del e-commerce (NestJS + TypeORM + PostgreSQL).

## Endpoints

| Método | Ruta | Descripción | Body |
|--------|------|-------------|------|
| GET | `/health` | Healthcheck | — |
| POST | `/auth/register` | Registro de cliente | `{ "email": "...", "password": "..." }` |
| POST | `/auth/login` | Login, devuelve JWT | `{ "email": "...", "password": "..." }` |

Respuesta de registro:

```json
{ "id": "uuid", "email": "user@example.com", "role": "CLIENT" }
```

Respuesta de login:

```json
{
  "access_token": "jwt...",
  "user": { "id": "uuid", "email": "user@example.com", "role": "CLIENT" }
}
```

## Variables de entorno

Copiar `.env.example` a `.env` para desarrollo local. En Podman Compose las
variables se inyectan desde el `podman-compose.yml` de la raíz.

| Variable | Default | Descripción |
|----------|---------|-------------|
| `PORT` | `3001` | Puerto HTTP |
| `DB_HOST` | `localhost` | Host de PostgreSQL |
| `DB_PORT` | `5432` | Puerto de PostgreSQL |
| `DB_USER` | — | Usuario de PostgreSQL |
| `DB_PASSWORD` | — | Password de PostgreSQL |
| `DB_NAME` | — | Base de datos |
| `DB_SYNC` | `true` | Sincroniza el esquema (solo demo) |
| `JWT_SECRET` | — | Secreto para firmar JWT |
| `JWT_EXPIRES_IN_SECONDS` | `3600` | Expiración del token |
| `CORS_ORIGIN` | `*` | Orígenes permitidos, separados por coma |

## Desarrollo local

```bash
npm install
npm run start:dev
```

## Seeder

Crea/actualiza usuarios de demostración con contraseñas hasheadas:

| Rol | Email | Password |
|-----|-------|----------|
| ADMIN | `admin@novatech.com` | `Admin123!` |
| CLIENT | `demo@example.com` | `secreto123` |
| CLIENT | `maria.lopez@example.com` | `Maria123!` |
| CLIENT | `carlos.ruiz@example.com` | `Carlos123!` |
| CLIENT | `ana.torres@example.com` | `Ana12345!` |

```bash
npm run build
npm run seed
```

En Podman Compose (imagen ya construida):

```bash
podman exec ecommerce-ms-auth node dist/seed.js
```

## Producción

```bash
npm run build
npm run start:prod
```

La imagen se construye con el `Dockerfile` multietapa e incluye solo
dependencias de producción, ejecutándose como usuario `node`.

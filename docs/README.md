# Documentación — NovaTech

Índice de la documentación técnica del proyecto.

## Guías

### [Redes, Containerfiles y pools de conexión](redes-containerfiles-y-pools.md)

Cómo se comunican los contenedores y cómo configurarlos correctamente.

- Modelo mental: Containerfile vs. red vs. Compose vs. app.
- Topología del stack y diagrama.
- Red propia de Podman (`ecommerce-net`), DNS interno y nombres de servicio.
- `EXPOSE` vs. `ports` y publicación de puertos.
- Orden de arranque con `depends_on` + healthchecks.
- Crear la red y los contenedores manualmente con `podman run`.
- Rootless, `host.containers.internal` y acceso desde otra computadora.
- Reglas de los Containerfiles y ejemplo completo.
- Pools de conexión:
  - `ms-auth`: TypeORM + `pg` (`DB_POOL_*`).
  - `ms-catalog`: Mongoose + driver de MongoDB (`MONGO_POOL_*`).
  - `frontend`: pools HTTP del navegador y de Next.js.
- Diagnóstico de red, DNS, puertos y conexiones activas.
- Checklist para añadir un servicio nuevo.

### [Taller: red de contenedores, Podman y GitHub Actions (PDF)](red-de-contenedores-novatech.pdf)

Guía paso a paso para la demostración en clase (versión editable en
[HTML](red-de-contenedores-novatech.html)):

- Arquitectura y mapa de la red `ecommerce-net`.
- Containerfiles con énfasis en escucha (`0.0.0.0`) y puertos (`EXPOSE`).
- Orquestación con énfasis en red, DNS por servicio y publicación de puertos.
- Pasos para levantar y verificar el stack.
- Ubicación y evidencia de los pools de conexión de ambos microservicios.
- Workflows de GitHub Actions (CI sobre la red Podman y merge manual a `main`).
- Guion Git de la demo y despliegue opcional.

### [Plan de CRUD y dashboard de administración](plan-admin.md)

Planificación (no implementada) para convertir la demo en un panel admin:

- Autorización por roles y guards JWT.
- CRUD de productos con filtros y paginación.
- Dashboard con KPIs, ventas y stock bajo.
- Gestión de usuarios y cambio de rol.
- Endurecimiento: rate limiting, CORS, refresh tokens, auditoría.
- Orden de implementación, API propuesta y criterios de aceptación.

## Referencias rápidas

| Tema | Archivo |
|------|---------|
| Requisitos y arranque en Linux, macOS y Windows | [`../AGENTS.md`](../AGENTS.md) |
| Configuración de servicios, red y healthchecks | [`../podman-compose.yml`](../podman-compose.yml) |
| Variables de entorno | [`../.env.example`](../.env.example) |
| Pool PostgreSQL | [`../ms-auth/src/app.module.ts`](../ms-auth/src/app.module.ts) |
| Pool MongoDB | [`../ms-catalog/src/app.module.ts`](../ms-catalog/src/app.module.ts) |
| URLs internas y públicas del frontend | [`../frontend/src/lib/api.ts`](../frontend/src/lib/api.ts) |
| Arranque y credenciales | [`../README.md`](../README.md) |

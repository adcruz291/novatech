# Plan de CRUD y dashboard de administración

Documento de planificación. **No implementado todavía.** Describe cómo pasar del
estado actual (tienda + login con roles) a un panel administrativo completo.

## Estado actual

- `ms-auth` autentica con JWT real. El token incluye `sub`, `email` y `role`.
- La entidad `User` soporta `ADMIN` y `CLIENT`, pero **no existe autorización por
  roles**: cualquier endpoint es público.
- `ms-catalog` ya tiene CRUD de productos y registro de ventas, pero también sin
  protección. El frontend no tiene rutas de administración.
- Usuarios sembrados:
  - `admin@novatech.com` / `Admin123!` → `ADMIN`
  - `demo@example.com` / `secreto123` → `CLIENT`
- La tienda guarda la sesión en `localStorage` (`novatech_session`) y muestra el
  rol en el header, pero no restringe vistas.

## Objetivo

Que un usuario `ADMIN` pueda iniciar sesión y gestionar productos, ventas y
usuarios desde `/admin`, mientras un `CLIENT` solo ve la tienda y compra.

---

## Fase 1 — Autorización por roles (base)

**Backend `ms-auth`**

1. Crear `JwtStrategy` (Passport) que valide el token con `JWT_SECRET`.
2. Crear `JwtAuthGuard` y `RolesGuard` + decorador `@Roles(UserRole.ADMIN)`.
3. Endpoints nuevos:
   - `GET /auth/me` → perfil del token.
   - `GET /users` (ADMIN) → listado de usuarios sin password.
   - `PATCH /users/:id/role` (ADMIN) → cambiar rol.
4. Añadir `issuer`/`audience` al JWT para endurecer validación.

**Catálogo**

1. Reutilizar el mismo `JWT_SECRET` para validar tokens de `ms-auth`.
2. Exponer un guard compartido (paquete interno `@ecommerce/auth` o copia
   mínima) y proteger:
   - `POST/PATCH/DELETE /products` → solo ADMIN.
   - `POST /sales` → cualquier usuario autenticado (CLIENT o ADMIN).
   - `GET /products` → público.
3. Añadir `userId`/`userEmail` a la venta para trazabilidad.

**Criterios de aceptación**

- Sin token: `401` en endpoints protegidos.
- Token CLIENT en ruta ADMIN: `403`.
- Token ADMIN: acceso correcto.
- La tienda sigue funcionando para invitados en modo lectura.

---

## Fase 2 — CRUD de productos para administración

El CRUD básico ya existe; esta fase lo completa:

1. **Backend**
   - Paginación, búsqueda (`?search=`) y filtro por categoría.
   - Ordenamiento (`?sort=precio|-precio|stock`).
   - Validación de imagen: URL o ruta local, tamaño máximo.
   - Endpoint `DELETE` con verificación de ventas asociadas (o borrado lógico
     `activo: false`).
   - Subida de imágenes (opcional): `POST /products/:id/image` con
     `multipart/form-data`, guardado en volumen y URL devuelta.
2. **Frontend `/admin/productos`**
   - Tabla responsiva: imagen, nombre, categoría, precio, stock, acciones.
   - Buscador, filtro por categoría y paginación.
   - Modal/drawer de alta y edición reutilizando `Input`, `Button`, `Card`.
   - Confirmación antes de eliminar y feedback de errores.

**Criterios de aceptación**

- Crear, editar y eliminar productos desde el panel.
- Los cambios se reflejan en la tienda sin reiniciar contenedores.
- Validaciones del backend visibles en el formulario.

---

## Fase 3 — Ventas y dashboard

1. **Backend**
   - `GET /sales` (ADMIN): listado paginado con filtros por fecha, estado de
     timbrado y producto.
   - `GET /sales/summary` (ADMIN): total vendido, número de ventas, ticket
     promedio, productos con bajo stock.
2. **Frontend `/admin`**
   - Tarjetas KPI: ventas del día/mes, ingresos, stock bajo.
   - Gráfica simple de ventas por día (sin librería pesada o con Recharts).
   - Últimas 5 ventas y productos con stock crítico.
3. **Frontend `/admin/ventas`**
   - Tabla con fecha, producto, cantidad, total y `status_timbrado`.
   - Filtros por rango de fechas y estado.

**Criterios de aceptación**

- Los KPI coinciden con los documentos de Mongo.
- Una venta nueva aparece en el panel y descuenta stock.

---

## Fase 4 — Usuarios y seguridad del panel

1. **Frontend `/admin/usuarios`**
   - Tabla de usuarios (email, rol, fecha de alta).
   - Cambio de rol con confirmación; impedir que un admin se quite a sí mismo.
2. **Protección de rutas**
   - `middleware.ts` redirige a `/login?next=/admin` si no hay sesión.
   - Layout `/admin` valida que el rol sea `ADMIN`; si no, `403` o redirección.
   - Ocultar el enlace “Admin” del header para CLIENT.
3. **Endurecimiento**
   - Rate limiting en login (`@nestjs/throttler`).
   - Expiración corta de access token + refresh token (fase posterior).
   - Auditoría básica: quién creó/modificó productos y cambió roles.
   - CORS restringido a `http://localhost:3000`.
   - Tests e2e de permisos (401/403/200).

**Criterios de aceptación**

- Un CLIENT no puede acceder ni por URL directa a `/admin/*`.
- Un ADMIN ve y opera el panel completo.
- No se expone `password` en ninguna respuesta.

---

## Fase 5 — Calidad y despliegue

- Tests unitarios de guards y servicios.
- Tests e2e con base de datos de prueba.
- Seed idempotente con admin, clientes y productos (ya existe base).
- Actualizar CI/CD: el pipeline ya construye por path; añadir job de tests antes
  del build.
- Documentar credenciales de demo y flujo de administración en el README.

---

## Orden recomendado y dependencias

```text
Fase 1 (roles/guards)
   ↓
Fase 2 (CRUD admin) → Fase 4 (usuarios/protección UI)
   ↓                        ↓
Fase 3 (dashboard/ventas) ←─┘
   ↓
Fase 5 (tests/CI)
```

1. **Fase 1 primero**: sin guards, cualquier panel es decorativo.
2. **Fase 2 después**: el CRUD es la operación principal del admin.
3. **Fase 3 con Fase 2 lista**: el dashboard consume datos reales del catálogo.
4. **Fase 4 al final del backend**: usuarios y endurecimiento.
5. **Fase 5 cierra**: tests y pipeline.

## Estructura propuesta del frontend

```text
src/app/admin/
├── layout.tsx          # validación de rol + sidebar
├── page.tsx            # dashboard KPI
├── productos/page.tsx  # tabla + CRUD
├── ventas/page.tsx     # historial de ventas
└── usuarios/page.tsx   # gestión de roles

src/components/admin/
├── AdminSidebar.tsx
├── StatCard.tsx
├── ProductsTable.tsx
├── ProductForm.tsx
└── SalesTable.tsx
```

## API propuesta (resumen)

| Método | Ruta | Rol | Descripción |
|--------|------|-----|-------------|
| GET | `/auth/me` | autenticado | Perfil actual |
| GET | `/users` | ADMIN | Lista usuarios |
| PATCH | `/users/:id/role` | ADMIN | Cambiar rol |
| GET | `/products` | público | Catálogo con filtros |
| POST | `/products` | ADMIN | Crear producto |
| PATCH | `/products/:id` | ADMIN | Editar producto |
| DELETE | `/products/:id` | ADMIN | Eliminar/desactivar |
| GET | `/sales` | ADMIN | Historial de ventas |
| GET | `/sales/summary` | ADMIN | KPIs del dashboard |
| POST | `/sales` | autenticado | Registrar compra |

## Riesgos y decisiones pendientes

- **Imágenes**: decidir entre rutas locales (`/products/*.jpg`, ya usadas) o
  almacenamiento externo (S3/MinIO) antes de habilitar subida.
- **Borrado de productos con ventas**: borrado lógico recomendado para no romper
  históricos.
- **Refresh tokens**: necesarios si se busca sesión persistente real; hoy el
  access token expira en 1 hora.
- **Autorización en ventas**: hoy el endpoint no valida el token; la Fase 1 debe
  cerrarlo.

# frontend

Tienda de tecnología NovaTech (Next.js 16 App Router + Tailwind CSS 4).

## Vistas

| Ruta | Descripción |
|------|-------------|
| `/` | Home y catálogo con imágenes. Consulta `ms-catalog` (`GET /products`) desde el servidor. |
| `/login` | Formulario de acceso contra `ms-auth` (`POST /auth/login`). |
| `/login?next=/...` | Login con retorno a la ruta indicada tras autenticarse. |

## Flujo de compra

1. Sin sesión, **Comprar** redirige a `/login?next=%2F%23catalogo`.
2. Al iniciar sesión se guarda `novatech_session` en `localStorage`.
3. **Continuar** vuelve al catálogo y el header muestra el usuario y su rol.
4. Con sesión, **Comprar** llama a `POST /sales` en `ms-catalog`, descuenta
   stock y muestra el timbrado simulado. Los errores de stock se muestran en la
   propia tarjeta.
5. **Salir** elimina la sesión.

Las imágenes de producto viven en `public/products/` y se referencian desde
MongoDB como rutas (`/products/*.jpg`).

Si `ms-catalog` no responde, la home muestra un catálogo de demostración con
un aviso visible, de modo que la interfaz siempre es navegable.

## Componentes

- `src/components/ui/`: `Button`, `Card`, `Input` reutilizables.
- `src/components/layout/`: `Header` y `Footer`.
- `src/components/store/ProductCard.tsx`: tarjeta de producto.
- `src/components/auth/LoginForm.tsx`: formulario con estados de carga, error y éxito.

## Variables de entorno

Copiar `.env.example` a `.env.local` para desarrollo local.

| Variable | Default | Uso |
|----------|---------|-----|
| `NEXT_PUBLIC_AUTH_API_URL` | `http://localhost:3001` | Login desde el navegador |
| `NEXT_PUBLIC_CATALOG_API_URL` | `http://localhost:3002` | Catálogo desde el navegador |
| `CATALOG_API_URL` | `http://localhost:3002` | Catálogo desde Server Components |

En Podman Compose, `CATALOG_API_URL` apunta a `http://ms-catalog:3002`; el login
del navegador usa la URL publicada en el host (`http://localhost:3001`).

## Desarrollo

```bash
npm install
npm run dev
```

## Producción

```bash
npm run build
npm start
```

El `Dockerfile` usa salida `standalone`, ejecuta como usuario `node` y expone
el puerto `3000`.

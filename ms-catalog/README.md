# ms-catalog

Microservicio de negocio y catálogo del e-commerce (NestJS + Mongoose + MongoDB).

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/health` | Healthcheck |
| GET | `/products` | Lista de productos |
| GET | `/products/:id` | Detalle de producto |
| POST | `/products` | Crea un producto |
| PATCH | `/products/:id` | Actualiza un producto |
| DELETE | `/products/:id` | Elimina un producto |
| POST | `/sales` | Registra una venta y descuenta stock |

### Producto

```json
{
  "nombre": "Teclado mecánico",
  "precio": 89.9,
  "stock": 10,
  "categoria": "Periféricos",
  "descripcion": "Formato compacto 75 %, switches hot-swap e iluminación RGB.",
  "imagen": "/products/teclado.jpg"
}
```

### Venta

```json
{ "id_producto": "66f...", "cantidad": 2 }
```

Respuesta:

```json
{
  "id": "66f...",
  "id_producto": "66f...",
  "cantidad": 2,
  "total": 179.8,
  "status_timbrado": "timbrado exitoso"
}
```

Si no hay stock suficiente devuelve `400`; si el producto no existe, `404`.

## Variables de entorno

Copiar `.env.example` a `.env` para desarrollo local. En Podman Compose las
variables se inyectan desde el `podman-compose.yml` de la raíz.

| Variable | Default | Descripción |
|----------|---------|-------------|
| `PORT` | `3002` | Puerto HTTP |
| `MONGO_URI` | — | URI completa (prioritaria) |
| `MONGO_HOST` | `localhost` | Host de MongoDB |
| `MONGO_PORT` | `27017` | Puerto de MongoDB |
| `MONGO_DB` | — | Base de datos |
| `MONGO_USER` | — | Usuario (opcional en local) |
| `MONGO_PASSWORD` | — | Password (opcional en local) |
| `CORS_ORIGIN` | `*` | Orígenes permitidos, separados por coma |

## Desarrollo local

```bash
npm install
npm run start:dev
```

## Seeder

Puebla 12 productos de demostración con categorías, descripciones e imágenes.
Reinicia las ventas para partir de un estado limpio:

```bash
npm run build
npm run seed
```

En Podman Compose (imagen ya construida):

```bash
podman exec ecommerce-ms-catalog node dist/seed.js
```

## Producción

```bash
npm run build
npm run start:prod
```

La imagen se construye con el `Dockerfile` multietapa e incluye solo
dependencias de producción, ejecutándose como usuario `node`.

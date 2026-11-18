# AGENTS.md — Guía para agentes de IA

Este archivo indica a un agente de IA (o a cualquier persona) **qué necesita cada
sistema operativo para levantar la red de contenedores de NovaTech** y dejar la
aplicación funcionando.

> `frontend/AGENTS.md` es documentación generada por Next.js y solo aplica al
> subdirectorio `frontend/`. Este archivo es la guía autoritativa del repositorio.

---

## 1. Objetivo al clonar

Dejar operativos estos cinco contenedores, todos `healthy`, conectados a la red
`ecommerce-net`:

```text
ecommerce-auth-db       PostgreSQL 16   :5432
ecommerce-ms-auth       NestJS          :3001
ecommerce-catalog-db    MongoDB 7       :27017
ecommerce-ms-catalog    NestJS          :3002
ecommerce-frontend      Next.js         :3000
```

Resultado esperado:

- Tienda: <http://localhost:3000>
- Catálogo: <http://localhost:3002/products> (12 productos tras el seed)
- Login: `admin@novatech.com` / `Admin123!`

---

## 2. Regla de oro

**No se necesita Node.js, npm, PostgreSQL ni MongoDB en el host.** Todo se
construye y ejecuta dentro de contenedores. El host solo necesita:

| Herramienta | Versión mínima | Para qué |
|-------------|----------------|----------|
| Podman | 5.0 | Motor de contenedores |
| `podman-compose` | 1.6 | Orquestación (o `podman compose`) |
| Git | cualquiera reciente | Clonar |
| ~4 GB de RAM y 3 GB de disco libres | — | Imágenes + builds |

Comprobar antes de nada:

```bash
podman --version
podman-compose --version
podman info --format '{{.Host.OS}}/{{.Host.Arch}}'
```

Si `podman-compose` no existe, alternativas en orden de preferencia:

```bash
podman compose version          # integrado en Podman 5 si hay proveedor
pipx install podman-compose     # recomendado como fallback
pip install --user podman-compose
```

---

## 3. Preparación por sistema operativo

### 3.1 Linux (nativo, recomendado)

```bash
# Fedora / RHEL
sudo dnf install -y podman podman-compose git

# Ubuntu / Debian (podman-compose de apt puede ser antiguo)
sudo apt update && sudo apt install -y podman git pipx
pipx install podman-compose

# Arch
sudo pacman -S --needed podman podman-compose git
```

Verificar rootless:

```bash
podman run --rm docker.io/library/hello-world
```

Si falla por *user namespaces* o *subuid/subgid*:

```bash
grep "$USER" /etc/subuid /etc/subgid   # deben existir rangos
podman system migrate
```

Otros ajustes:

```bash
# Servidor headless: mantener contenedores tras cerrar sesión
loginctl enable-linger "$USER"

# firewalld: permitir los puertos publicados (o la zona ya los abre)
sudo firewall-cmd --permanent --add-port=3000-3002/tcp
sudo firewall-cmd --permanent --add-port=5432/tcp
sudo firewall-cmd --permanent --add-port=27017/tcp
sudo firewall-cmd --reload
```

> SELinux: los volúmenes con nombre funcionan sin cambios. Si se añade un bind
> mount, usar el sufijo `:Z` (p. ej. `-v "$PWD/data":/data:Z`).

### 3.2 macOS

```bash
# Opción A: Homebrew
brew install podman podman-compose

# Opción B: Podman Desktop (incluye la máquina virtual)
brew install --cask podman-desktop
```

Podman en macOS **siempre** usa una VM Linux. Crearla y arrancarla:

```bash
podman machine init --cpus 4 --memory 4096 --disk-size 30
podman machine start
podman machine list
```

Notas:

- Clonar el repo dentro de `$HOME` (p. ej. `~/novatech`). Evitar rutas fuera de
  los directorios compartidos por la VM (`$HOME`, `/private`, `/var/folders`).
- Apple Silicon funciona sin Rosetta: las imágenes usadas son multi-arquitectura.
- Si la VM se queda sin memoria: `podman machine stop && podman machine set --memory 4096 && podman machine start`.
- Tras reiniciar el equipo hay que volver a ejecutar `podman machine start`.

### 3.3 Windows

Requisitos: Windows 10/11 con **WSL2** y virtualización habilitada.

**Opción recomendada: todo dentro de WSL2 (Ubuntu)**

```powershell
wsl --install -d Ubuntu
```

Dentro de la terminal WSL:

```bash
sudo apt update && sudo apt install -y podman git pipx
pipx install podman-compose
```

Si WSL no trae Podman o falla, instalar **Podman Desktop** en Windows y
asegurarse de que el backend sea la máquina WSL2 (`podman machine list`).

**Opción PowerShell (Podman Desktop + máquina Podman)**

```powershell
podman machine init --cpus 4 --memory 4096 --disk-size 30
podman machine start
podman machine list
```

Reglas específicas de Windows:

1. **Clonar dentro del sistema de archivos de WSL** (`~/novatech`), no en
   `/mnt/c/...`: el rendimiento y los permisos son mucho mejores.
2. **Saltos de línea**: antes de clonar, ejecutar
   `git config --global core.autocrlf input`. Si `scripts/seed.sh` ya se clonó
   con CRLF, convertir con `dos2unix scripts/seed.sh` o ejecutarlo con
   `wsl bash ./scripts/seed.sh`.
3. `cp` y `./scripts/seed.sh` son comandos de shell. En PowerShell usar
   `Copy-Item .env.example .env` y el seed por `podman exec` (ver §6).
4. Aceptar el aviso del Firewall de Windows para redes privadas; si no, los
   puertos `3000-3002` no serán accesibles desde el navegador.
5. No ejecutar Podman como administrador; el modo rootless es el soportado.

---

## 4. Puesta en marcha (todos los SO)

Desde la raíz del repositorio:

```bash
cp .env.example .env

# Construir y arrancar (la primera vez tarda varios minutos)
podman-compose up -d --build

# Alternativa si existe el comando integrado
podman compose up -d --build
```

PowerShell equivalente:

```powershell
Copy-Item .env.example .env
podman-compose up -d --build
```

Esperar a que **todos** los servicios estén `healthy` (hasta ~90 s la primera
vez por los healthchecks y el build):

```bash
podman-compose ps
```

Si algún contenedor queda en `starting`, esperar y repetir. Si queda en
`unhealthy`, revisar logs:

```bash
podman-compose logs --tail 80 ms-auth
podman-compose logs --tail 80 ms-catalog
podman-compose logs --tail 80 frontend
```

---

## 5. Verificación mínima

```bash
curl -fsS http://localhost:3000/            >/dev/null && echo "frontend OK"
curl -fsS http://localhost:3001/health      && echo
curl -fsS http://localhost:3002/health      && echo
curl -fsS http://localhost:3002/products | head -c 200
```

Windows PowerShell:

```powershell
Invoke-WebRequest http://localhost:3000 -UseBasicParsing | Select-Object StatusCode
Invoke-WebRequest http://localhost:3002/products -UseBasicParsing | Select-Object StatusCode
```

Prueba de login:

```bash
curl -sS -X POST http://localhost:3001/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@novatech.com","password":"Admin123!"}'
```

Debe devolver `access_token` y `user.role = "ADMIN"`.

---

## 6. Seed de datos

Linux / macOS / WSL:

```bash
chmod +x scripts/seed.sh
./scripts/seed.sh
```

Windows sin bash (PowerShell):

```powershell
podman exec ecommerce-ms-auth node dist/seed.js
podman exec ecommerce-ms-catalog node dist/seed.js
```

Resultado esperado:

```text
Seeder ms-auth: 5 usuarios creados/actualizados (1 ADMIN, 4 CLIENT).
Seeder ms-catalog: 12 productos insertados y ventas reiniciadas.
```

> El seed es idempotente para usuarios y productos, pero **reinicia las ventas**.
> No ejecutarlo si se quieren conservar ventas de prueba.

---

## 7. Cómo funciona la red (contexto para el agente)

- Compose crea la red bridge `ecommerce-net` con nombre fijo.
- El DNS interno resuelve **nombres de servicio**: `auth-db`, `catalog-db`,
  `ms-auth`, `ms-catalog`. Nunca usar `localhost` entre contenedores.
- Los puertos `ports` solo publican hacia el host; dentro de la red se usa el
  puerto del contenedor (`3001`, `3002`, `5432`, `27017`).
- Los backends escuchan en `0.0.0.0` (requisito para que el puerto publicado
  funcione).
- `depends_on` + `healthcheck` garantizan el orden de arranque.
- `NEXT_PUBLIC_AUTH_API_URL` y `NEXT_PUBLIC_CATALOG_API_URL` se incrustan en el
  bundle **en build time**. Si se accede desde otra máquina, reconstruir con la
  IP/dominio reales (ver `docs/redes-containerfiles-y-pools.md`).

Detalle completo: [`docs/redes-containerfiles-y-pools.md`](docs/redes-containerfiles-y-pools.md).

---

## 8. Variables relevantes

Todas viven en `.env` (creado desde `.env.example`). Defaults seguros para
desarrollo local:

| Variable | Default | Nota |
|----------|---------|------|
| `FRONTEND_PORT` / `AUTH_PORT` / `CATALOG_PORT` | `3000` / `3001` / `3002` | Puertos del host |
| `POSTGRES_PORT` / `MONGO_PORT` | `5432` / `27017` | Publicados para depuración |
| `JWT_SECRET` | `dev_jwt_secret_change_me` | Cambiar fuera de demo |
| `CORS_ORIGIN` | `http://localhost:3000` | Debe coincidir con el origen real |
| `DB_POOL_MAX` | `10` | Pool de `ms-auth` |
| `MONGO_POOL_MAX` | `20` | Pool de `ms-catalog` |
| `DB_SYNC` | `true` | Solo desarrollo; en producción usar migraciones |

No commitear `.env`: está en `.gitignore`.

---

## 9. Problemas frecuentes y solución

| Síntoma | SO típico | Causa | Solución |
|---------|-----------|-------|----------|
| `podman: command not found` | Windows | CLI no está en PATH | Usar WSL2 o reiniciar tras instalar Podman Desktop |
| `Cannot connect to Podman socket` | macOS / Windows | VM apagada | `podman machine start` |
| `podman-compose: command not found` | Todos | No instalado | `pipx install podman-compose` o `podman compose` |
| `container name already in use` | Todos | Contenedor previo | `podman rm -f ecommerce-frontend ecommerce-ms-auth ecommerce-ms-catalog` y reintentar |
| `dependent containers must be removed` | Todos | Orden de borrado | Borrar primero `ecommerce-frontend` |
| `scripts/seed.sh: bad interpreter` | Windows | CRLF | `dos2unix scripts/seed.sh` o `git config core.autocrlf input` |
| `permission denied` en volúmenes | Linux | SELinux | Añadir `:Z` al bind mount |
| `ENOTFOUND auth-db` | Todos | Contenedor fuera de la red | Verificar `networks: [ecommerce-net]` |
| `ECONNREFUSED` al inicio | Todos | Base aún no lista | Esperar healthcheck; no saltarse `service_healthy` |
| Puerto en uso | Todos | Otro servicio local | Cambiar `*_PORT` en `.env` |
| Build falla con `ETIMEDOUT` en npm | Todos | Red/registry | Reintentar `podman-compose build`; no tocar el lockfile |
| `remaining connection slots reserved` | Todos | Pools > `max_connections` | Bajar `DB_POOL_MAX` |
| Frontend sin estilos | Todos | Build incompleto o variable de build | `podman-compose build --no-cache frontend` |

---

## 10. Reglas para modificar el proyecto

1. **No cambiar** `name: ecommerce-net` ni el nombre de la red: otros comandos y
   la documentación dependen de ella.
2. Los servicios nuevos deben declarar `networks: [ecommerce-net]` y escuchar en
   `0.0.0.0`.
3. No hornear credenciales ni hostnames internos en los `Dockerfile`.
4. Los Containerfiles no crean redes ni publican puertos: eso es de Compose.
5. Mantener los `healthcheck` y `depends_on: condition: service_healthy`.
6. `podman-compose down -v` **borra las bases de datos**. Usarlo solo si se pide
   explícitamente.
7. Tras cambiar variables de pool, recrear el servicio:
   `podman rm -f ecommerce-ms-auth && podman-compose up -d --no-build ms-auth`.
8. No ejecutar `npm install` en el host para “arreglar” el build: las imágenes se
   construyen dentro de Podman.

---

## 11. Apagar y reiniciar

```bash
# Detener conservando datos
podman-compose down

# Reiniciar todo
podman-compose up -d

# Reiniciar un servicio
podman-compose restart ms-catalog

# Borrar también volúmenes (destructivo)
podman-compose down -v
```

En macOS/Windows, recordar `podman machine stop` al terminar si se quiere liberar
RAM.

---

## 12. Referencias

| Archivo | Contenido |
|---------|-----------|
| [`README.md`](README.md) | Arranque, credenciales, configuración y troubleshooting |
| [`docs/redes-containerfiles-y-pools.md`](docs/redes-containerfiles-y-pools.md) | Red de Podman, Containerfiles y pools de conexión |
| [`docs/plan-admin.md`](docs/plan-admin.md) | Plan del panel de administración |
| [`podman-compose.yml`](podman-compose.yml) | Servicios, red, puertos y healthchecks |
| [`.env.example`](.env.example) | Todas las variables de entorno |

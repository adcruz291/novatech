#!/usr/bin/env bash
#
# NovaTech — lanzador de la red de contenedores
#
# Uso:
#   novatech-launcher.sh [up|down|restart|status|logs|seed|open] [opciones]
#
# Opciones:
#   --build      Fuerza la reconstrucción de las imágenes
#   --no-open    No abre el navegador al terminar
#   -h, --help   Muestra esta ayuda
#
# Pensado para ejecutarse desde el escritorio (ver scripts/install-desktop.sh),
# pero también funciona desde una terminal normal.

set -Eeuo pipefail

SCRIPT_PATH="$(readlink -f "${BASH_SOURCE[0]}")"
SCRIPT_DIR="$(dirname "$SCRIPT_PATH")"
REPO_DIR="$(dirname "$SCRIPT_DIR")"
ICON="$REPO_DIR/assets/novatech.svg"

STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/novatech"
LOG_FILE="$STATE_DIR/launcher.log"
mkdir -p "$STATE_DIR"

# Rotación simple del log (1 MB)
if [[ -f "$LOG_FILE" ]] && (( $(stat -c%s "$LOG_FILE" 2>/dev/null || echo 0) > 1048576 )); then
  mv -f "$LOG_FILE" "$LOG_FILE.1"
fi

# Colores solo si el destino original es una terminal
if [[ -t 1 ]]; then
  BOLD=$'\033[1m'; RESET=$'\033[0m'
  BLUE=$'\033[38;5;39m'; GREEN=$'\033[38;5;42m'
  YELLOW=$'\033[38;5;214m'; RED=$'\033[38;5;203m'
  DIM=$'\033[2m'
else
  BOLD=''; RESET=''; BLUE=''; GREEN=''; YELLOW=''; RED=''; DIM=''
fi

# Todo queda también en el log
exec > >(tee -a "$LOG_FILE") 2>&1

ACTION="up"
OPEN_BROWSER=1
FORCE_BUILD=0

info() { printf '%b\n' "${BLUE}==>${RESET} $*"; }
ok()   { printf '%b\n' "${GREEN}✔${RESET} $*"; }
warn() { printf '%b\n' "${YELLOW}!${RESET} $*"; }
err()  { printf '%b\n' "${RED}✖${RESET} $*"; }

die() {
  err "$*"
  notify "NovaTech — error" "$*"
  pause_if_tty
  exit 1
}

notify() {
  local title="$1" body="$2"
  if command -v notify-send >/dev/null 2>&1; then
    timeout 5 notify-send -a "NovaTech" -i "$ICON" "$title" "$body" >/dev/null 2>&1 || true
  fi
}

pause_if_tty() {
  if [[ -t 0 ]]; then
    printf '\n%sPulsa Enter para cerrar…%s' "$DIM" "$RESET"
    read -r _ || true
  fi
}

on_error() {
  local code=$?
  printf '\n'
  err "La operación falló (código $code)."
  printf '%sLog completo: %s%s\n' "$DIM" "$LOG_FILE" "$RESET"
  notify "NovaTech — error" "No se pudo completar la operación. Revisa el log."
  pause_if_tty
  exit "$code"
}
trap on_error ERR

usage() {
  cat <<EOF
${BOLD}NovaTech${RESET} — lanzador de la red de contenedores

Uso:
  novatech-launcher.sh [comando] [opciones]

Comandos:
  up         Levanta todos los contenedores (por defecto)
  down       Detiene los contenedores conservando los datos
  restart    Reinicia la red de contenedores
  status     Muestra el estado y la salud de los servicios
  logs       Sigue los logs de todos los servicios (Ctrl+C para salir)
  seed       Vuelve a sembrar usuarios/productos (reinicia ventas)
  open       Abre la tienda en el navegador

Opciones:
  --build    Fuerza la reconstrucción de las imágenes
  --no-open  No abre el navegador automáticamente
  -h, --help Muestra esta ayuda

Ejemplos:
  novatech-launcher.sh
  novatech-launcher.sh --build
  novatech-launcher.sh status
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    up|start)       ACTION="up" ;;
    down|stop)      ACTION="down" ;;
    restart)        ACTION="restart" ;;
    status|ps)      ACTION="status" ;;
    logs)           ACTION="logs" ;;
    seed)           ACTION="seed" ;;
    open)           ACTION="open" ;;
    --build|--rebuild) FORCE_BUILD=1 ;;
    --no-open)      OPEN_BROWSER=0 ;;
    -h|--help)      usage; exit 0 ;;
    *)              err "Opción desconocida: $1"; printf '\n'; usage; exit 2 ;;
  esac
  shift
done

# Evita dos lanzamientos simultáneos (doble clic)
if command -v flock >/dev/null 2>&1; then
  exec 9>"$STATE_DIR/launcher.lock"
  if ! flock -n 9; then
    warn "Ya hay una operación de NovaTech en curso."
    exit 0
  fi
fi

cd "$REPO_DIR"

ensure_tools() {
  if ! command -v podman >/dev/null 2>&1; then
    die "Podman no está instalado o no está en el PATH."
  fi

  if command -v podman-compose >/dev/null 2>&1; then
    COMPOSE=(podman-compose)
  elif podman compose version >/dev/null 2>&1; then
    COMPOSE=(podman compose)
  else
    die "No se encontró un proveedor de Compose (podman-compose o podman compose)."
  fi
}

ensure_env() {
  if [[ ! -f "$REPO_DIR/.env" ]]; then
    info "No existe .env; creando a partir de .env.example…"
    cp "$REPO_DIR/.env.example" "$REPO_DIR/.env"
    ok "Archivo .env creado"
  fi

  # Carga puertos y credenciales para el propio lanzador
  set -a
  # shellcheck disable=SC1091
  source "$REPO_DIR/.env"
  set +a
}

needs_build() {
  local img
  for img in \
    "localhost/ecommerce_frontend:latest" \
    "localhost/ecommerce_ms-auth:latest" \
    "localhost/ecommerce_ms-catalog:latest"; do
    podman image exists "$img" >/dev/null 2>&1 || return 0
  done
  return 1
}

wait_healthy() {
  local timeout="${1:-240}"
  local start=$SECONDS
  local containers=(
    ecommerce-auth-db
    ecommerce-catalog-db
    ecommerce-ms-auth
    ecommerce-ms-catalog
    ecommerce-frontend
  )
  local c st all

  while (( SECONDS - start < timeout )); do
    all=1
    for c in "${containers[@]}"; do
      st="$(podman inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$c" 2>/dev/null || echo "missing")"
      [[ "$st" == "healthy" ]] || all=0
    done
    if (( all == 1 )); then
      return 0
    fi
    sleep 3
  done
  return 1
}

seed_if_empty() {
  local url="http://localhost:${CATALOG_PORT:-3002}/products"
  local body="" compact=""
  local i

  for i in {1..10}; do
    body="$(curl -fsS --max-time 3 "$url" 2>/dev/null || true)"
    [[ -n "$body" ]] && break
    sleep 2
  done

  compact="${body//[[:space:]]/}"
  if [[ -z "$compact" || "$compact" == "[]" ]]; then
    info "Catálogo vacío: sembrando usuarios y productos…"
    podman exec ecommerce-ms-auth node dist/seed.js
    podman exec ecommerce-ms-catalog node dist/seed.js
    ok "Datos sembrados"
  else
    ok "Datos existentes detectados (no se reinician las ventas)"
  fi
}

open_browser() {
  local url="http://localhost:${FRONTEND_PORT:-3000}"
  if command -v xdg-open >/dev/null 2>&1; then
    nohup xdg-open "$url" >/dev/null 2>&1 &
    ok "Abriendo $url"
  else
    warn "xdg-open no está disponible. Abre manualmente: $url"
  fi
}

print_status() {
  info "Estado de los servicios"
  "${COMPOSE[@]}" ps || true
}

do_up() {
  ensure_env
  ensure_tools

  local args=(-d)
  if (( FORCE_BUILD )) || needs_build; then
    info "Construyendo imágenes y levantando la red ecommerce-net…"
    args+=(--build)
  else
    info "Levantando la red ecommerce-net…"
  fi

  notify "NovaTech" "Levantando contenedores…"
  "${COMPOSE[@]}" up "${args[@]}" 9>&-

  info "Esperando a que los 5 servicios estén healthy…"
  if ! wait_healthy 240; then
    print_status
    "${COMPOSE[@]}" logs --tail 120 9>&- || true
    die "Los servicios no llegaron a healthy a tiempo."
  fi
  ok "Todos los servicios están healthy"

  seed_if_empty
  print_status

  notify "NovaTech" "Servicios listos en http://localhost:${FRONTEND_PORT:-3000}"
  if (( OPEN_BROWSER )); then
    open_browser
  fi

  printf '\n%bNovaTech está en marcha.%b Tienda: %shttp://localhost:%s%s\n' \
    "$BOLD" "$RESET" "$BLUE" "${FRONTEND_PORT:-3000}" "$RESET"
  if [[ -t 0 ]]; then
    sleep 2
  fi
}

do_down() {
  ensure_tools
  info "Deteniendo contenedores (los datos se conservan)…"
  "${COMPOSE[@]}" down 9>&-
  ok "Contenedores detenidos"
  notify "NovaTech" "Contenedores detenidos"
}

do_restart() {
  ensure_env
  ensure_tools
  info "Reiniciando contenedores…"
  "${COMPOSE[@]}" restart 9>&-
  if wait_healthy 180; then
    ok "Servicios reiniciados y healthy"
  else
    warn "Algún servicio aún no está healthy"
  fi
  print_status
  notify "NovaTech" "Servicios reiniciados"
}

do_status() {
  ensure_env
  ensure_tools
  print_status
  printf '\n%bPuertos:%b frontend %s · auth %s · catálogo %s\n' \
    "$BOLD" "$RESET" \
    "${FRONTEND_PORT:-3000}" "${AUTH_PORT:-3001}" "${CATALOG_PORT:-3002}"
}

do_logs() {
  ensure_tools
  info "Siguiendo logs (Ctrl+C para salir)…"
  "${COMPOSE[@]}" logs -f --tail 100 9>&-
}

do_seed() {
  ensure_env
  ensure_tools
  warn "El seed reinicia las ventas de prueba."
  podman exec ecommerce-ms-auth node dist/seed.js
  podman exec ecommerce-ms-catalog node dist/seed.js
  ok "Datos sembrados"
  notify "NovaTech" "Datos de demostración sembrados"
}

case "$ACTION" in
  up)      do_up ;;
  down)    do_down ;;
  restart) do_restart ;;
  status)  do_status ;;
  logs)    do_logs ;;
  seed)    do_seed ;;
  open)    ensure_env; open_browser ;;
esac

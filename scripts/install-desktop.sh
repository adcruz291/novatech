#!/usr/bin/env bash
#
# Instala NovaTech como aplicación de escritorio y comando de terminal.
#
# - Crea un acceso directo en el menú de aplicaciones (~/.local/share/applications).
# - Copia el lanzador a un acceso sin espacios (~/.local/bin/novatech).
# - Copia el icono al tema de iconos del usuario.
# - Añade un lanzador al escritorio, si existe el directorio.
#
# Reejecútalo si mueves el repositorio de carpeta.

set -euo pipefail

SCRIPT_PATH="$(readlink -f "${BASH_SOURCE[0]}")"
SCRIPT_DIR="$(dirname "$SCRIPT_PATH")"
REPO_DIR="$(dirname "$SCRIPT_DIR")"
LAUNCHER="$SCRIPT_DIR/novatech-launcher.sh"

BIN_DIR="$HOME/.local/bin"
DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}"
APPS_DIR="$DATA_DIR/applications"
ICON_DIR="$DATA_DIR/icons/hicolor/scalable/apps"
DESKTOP_DIR="$(xdg-user-dir DESKTOP 2>/dev/null || true)"

[[ -n "$DESKTOP_DIR" && "$DESKTOP_DIR" != "$HOME" ]] || DESKTOP_DIR="$HOME/Desktop"

if [[ ! -f "$LAUNCHER" ]]; then
  echo "No se encuentra el lanzador: $LAUNCHER" >&2
  exit 1
fi

chmod +x "$LAUNCHER"

mkdir -p "$BIN_DIR" "$APPS_DIR" "$ICON_DIR"

# Acceso sin espacios (el repositorio está en una ruta con espacios)
ln -sfn "$LAUNCHER" "$BIN_DIR/novatech"
echo "✔ Comando instalado: $BIN_DIR/novatech"

# Icono del tema del usuario, para poder usar Icon=novatech
cp -f "$REPO_DIR/assets/novatech.svg" "$ICON_DIR/novatech.svg"
echo "✔ Icono instalado: $ICON_DIR/novatech.svg"

# Entrada de menú de aplicaciones
cat > "$APPS_DIR/novatech.desktop" <<EOF
[Desktop Entry]
Type=Application
Version=1.0
Name=NovaTech
GenericName=Tienda NovaTech
Comment=Levanta la red de contenedores de NovaTech con Podman
Exec="$BIN_DIR/novatech"
Path=$REPO_DIR
Icon=novatech
Terminal=true
Categories=Development;Network;
Keywords=novatech;podman;containers;contenedores;docker;ecommerce;
StartupNotify=true
EOF

chmod +x "$APPS_DIR/novatech.desktop"
echo "✔ Aplicación instalada: $APPS_DIR/novatech.desktop"

# Copia al escritorio (si existe)
if [[ -d "$DESKTOP_DIR" ]]; then
  cp -f "$APPS_DIR/novatech.desktop" "$DESKTOP_DIR/novatech.desktop"
  chmod +x "$DESKTOP_DIR/novatech.desktop"
  echo "✔ Acceso directo en el escritorio: $DESKTOP_DIR/novatech.desktop"
else
  echo "· No se encontró directorio de escritorio; se omite el acceso directo."
fi

# Confianza del lanzador en GNOME (en KDE basta con el bit de ejecución)
if command -v gio >/dev/null 2>&1 && [[ -d "$DESKTOP_DIR" ]]; then
  gio set "$DESKTOP_DIR/novatech.desktop" metadata::trusted true >/dev/null 2>&1 || true
fi

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
fi

if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -f -t "$DATA_DIR/icons/hicolor" >/dev/null 2>&1 || true
fi

if command -v kbuildsycoca6 >/dev/null 2>&1; then
  kbuildsycoca6 --noincremental >/dev/null 2>&1 || true
elif command -v kbuildsycoca5 >/dev/null 2>&1; then
  kbuildsycoca5 --noincremental >/dev/null 2>&1 || true
fi

cat <<EOF

Listo. NovaTech ya aparece en el menú de aplicaciones y en el escritorio.

- Doble clic en el icono "NovaTech" para levantar los contenedores.
- Desde terminal: $BIN_DIR/novatech
  (o añade $BIN_DIR al PATH y usa: novatech)

Notas:
- El lanzador abre una terminal para mostrar el progreso.
- Si el escritorio no abre el icono, revisa los permisos de ejecución o
  vuelve a ejecutar este instalador.
EOF

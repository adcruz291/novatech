#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

echo "Ejecutando seeders (requiere contenedores e imágenes actualizadas)..."
podman exec ecommerce-ms-auth node dist/seed.js
podman exec ecommerce-ms-catalog node dist/seed.js
echo "Seeders completados."

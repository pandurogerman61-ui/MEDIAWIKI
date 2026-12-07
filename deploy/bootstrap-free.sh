#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -f .env ]; then
    echo 'Falta la configuración privada .env.' >&2
    exit 1
fi
guia_provider=$(sed -n 's/^AI_PROVIDER=//p' .env | tail -n 1 | tr -d '\r')
guia_model=$(sed -n 's/^AI_MODEL=//p' .env | tail -n 1 | tr -d '\r')
case "$guia_provider" in
    ollama|none|'') ;;
    *) echo 'Este despliegue gratuito admite IA local o IA desactivada; no habilita API externas.' >&2; exit 1 ;;
esac
if [ "$guia_provider" = ollama ] && [ "$guia_model" != qwen2.5:1.5b ]; then
    echo 'El modelo comprobado para este despliegue es qwen2.5:1.5b.' >&2
    exit 1
fi
if ! command -v docker >/dev/null; then
    sudo -n apt-get update
    sudo -n apt-get install -y --no-install-recommends docker.io docker-compose-v2
fi
sudo -n systemctl enable --now docker
compose=(sudo -n docker compose -f docker-compose.yml -f deploy/compose.production.yml)
if [ "$guia_provider" = ollama ]; then
    compose+=(-f deploy/compose.ollama.yml)
fi
"${compose[@]}" config --quiet
"${compose[@]}" build
if [ "$guia_provider" = ollama ]; then
    "${compose[@]}" up -d --wait ollama
    "${compose[@]}" exec -T ollama ollama pull "$guia_model"
fi
"${compose[@]}" up -d db antivirus guiaia
"${compose[@]}" run --rm wiki php /opt/guiawiki/scripts/install-docker.php
"${compose[@]}" --profile jobs up -d
"${compose[@]}" ps


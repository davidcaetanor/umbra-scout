#!/usr/bin/env sh
set -eu

COMMIT=${1:?uso: attumbra.sh <commit>}
case "$COMMIT" in
  *[!0-9a-f]*) echo "commit invalido: $COMMIT" >&2; exit 1 ;;
esac
TAG=$(printf '%.7s' "$COMMIT")
REPOSITORIO=davidcaetanor/umbra-scout
PASTA=$(cd "$(dirname "$0")" && pwd)
cd "$PASTA"

baixar() {
  curl -fsSL "https://raw.githubusercontent.com/$REPOSITORIO/$COMMIT/deploy/$1" -o "$1.novo"
  mv "$1.novo" "$1"
}

fixar_imagem() {
  if docker manifest inspect "ghcr.io/davidcaetanor/$1:$TAG" > /dev/null 2>&1; then
    if grep -q "^$2=" .env; then
      sed -i "s/^$2=.*/$2=$TAG/" .env
    else
      printf '%s=%s\n' "$2" "$TAG" >> .env
    fi
    echo "$1: $TAG"
  else
    echo "$1: sem imagem em $TAG, segue a atual ($(sed -n "s/^$2=//p" .env | tail -n 1))"
  fi
}

baixar compose.yaml
baixar backup.sh
chmod 700 backup.sh
docker compose config --quiet

./backup.sh

fixar_imagem umbra-api UMBRA_IMAGE_TAG
fixar_imagem umbra-web UMBRA_WEB_IMAGE_TAG

docker compose pull
docker compose up -d --remove-orphans

for _ in $(seq 1 24); do
  if [ "$(docker compose ps api --format '{{.Health}}')" = healthy ] \
    && [ "$(docker compose ps web --format '{{.Health}}')" = healthy ]; then
    docker compose ps --format 'table {{.Service}}\t{{.Image}}\t{{.Status}}'
    exit 0
  fi
  sleep 5
done

docker compose ps --format 'table {{.Service}}\t{{.Image}}\t{{.Status}}'
echo "api ou web sem ficar saudavel em 2 minutos; veja docker compose logs api web" >&2
exit 1

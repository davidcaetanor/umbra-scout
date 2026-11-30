#!/usr/bin/env sh
set -eu

PASTA=$(cd "$(dirname "$0")" && pwd)
cd "$PASTA"

ler_variavel() {
  sed -n "s/^$1=//p" .env | tail -n 1
}

DIAS=$(ler_variavel UMBRA_BACKUP_DIAS)
DIAS=${DIAS:-10}
DESTINO=$(ler_variavel UMBRA_BACKUP_PASTA)
DESTINO=${DESTINO:-$PASTA/backups}
REMOTO=$(ler_variavel UMBRA_BACKUP_REMOTO)
DESTINATARIO=$(ler_variavel UMBRA_BACKUP_AGE_DESTINATARIO)

umask 077
mkdir -p "$DESTINO"
NOME="umbra-$(date -u +%Y%m%dT%H%M%SZ).dump"
ARQUIVO="$DESTINO/$NOME"

docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$ARQUIVO.parcial"
docker compose exec -T postgres pg_restore --list < "$ARQUIVO.parcial" > /dev/null
mv "$ARQUIVO.parcial" "$ARQUIVO"
echo "backup local: $ARQUIVO ($(du -h "$ARQUIVO" | cut -f1))"

if [ -n "$REMOTO" ]; then
  if [ -z "$DESTINATARIO" ]; then
    echo "UMBRA_BACKUP_REMOTO exige UMBRA_BACKUP_AGE_DESTINATARIO: a cópia só sai cifrada" >&2
    exit 1
  fi
  age -r "$DESTINATARIO" -o "$ARQUIVO.age" "$ARQUIVO"
  # Armazenamento S3 com retenção de objeto pode recusar o HEAD que o rclone faz depois do upload; a conferência é feita pela listagem.
  rclone copyto "$ARQUIVO.age" "$REMOTO/$NOME.age" --s3-no-head --retries 1
  LOCAL=$(wc -c < "$ARQUIVO.age" | tr -d ' ')
  REMOTO_TAMANHO=$(rclone lsf --format s --files-only --include "$NOME.age" "$REMOTO")
  rm -f "$ARQUIVO.age"
  if [ "$REMOTO_TAMANHO" != "$LOCAL" ]; then
    echo "copia remota com tamanho $REMOTO_TAMANHO, esperado $LOCAL: $REMOTO/$NOME.age" >&2
    exit 1
  fi
  echo "copia remota: $REMOTO/$NOME.age ($LOCAL bytes conferidos)"
fi

find "$DESTINO" -name 'umbra-*.dump' -type f -mmin +$((DIAS * 1440)) -print -delete

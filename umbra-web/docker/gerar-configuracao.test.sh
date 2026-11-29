#!/bin/sh
set -u

SCRIPT="$(dirname "$0")/gerar-configuracao.sh"
TRABALHO=$(mktemp -d)
trap 'rm -rf "$TRABALHO"' EXIT
FALHAS=0

mkdir -p "$TRABALHO/paginas/catalogo"
for pagina in index.html index.csr.html catalogo/index.html; do
  printf '<html><head>\n<!-- configuracao -->\n</head></html>\n' > "$TRABALHO/paginas/$pagina"
done
printf 'nao e pagina\n' > "$TRABALHO/paginas/robots.txt"

gerar() {
  rm -rf "$TRABALHO/saida" && mkdir "$TRABALHO/saida"
  UMBRA_WEB_API_URL="$1" UMBRA_WEB_LOGIN_GOOGLE="$2" sh "$SCRIPT" "$TRABALHO/paginas" "$TRABALHO/saida" 2>/dev/null
}

conferir() {
  if [ "$2" -eq 0 ]; then echo "ok    $1"; else echo "FALHA $1"; FALHAS=$((FALHAS + 1)); fi
}

gerar 'https://api.exemplo.com' true
conferir 'origem valida gera o bloco no index' \
  "$(grep -cF '<script id="configuracao" type="application/json">{"apiUrl":"https://api.exemplo.com","loginGoogle":true}</script>' "$TRABALHO/saida/index.html" | grep -qx 1; echo $?)"
conferir 'origem valida gera o config.json igual ao bloco' \
  "$(grep -qxF '{"apiUrl":"https://api.exemplo.com","loginGoogle":true}' "$TRABALHO/saida/config.json"; echo $?)"
for pagina in index.csr.html catalogo/index.html; do
  conferir "bloco embutido em $pagina"     "$(grep -qF '<script id="configuracao" type="application/json">{"apiUrl":"https://api.exemplo.com","loginGoogle":true}</script>' "$TRABALHO/saida/$pagina"; echo $?)"
done
conferir 'arquivo que nao e pagina fica de fora' "$([ ! -e "$TRABALHO/saida/robots.txt" ]; echo $?)"
conferir 'marcador some do index gerado' "$(grep -qF '<!-- configuracao -->' "$TRABALHO/saida/index.html"; [ $? -eq 1 ]; echo $?)"

gerar 'http://localhost:8080' false
conferir 'origem local com porta aceita' "$?"

for invalida in '' 'api.exemplo.com' 'ftp://api.exemplo.com' 'https://api.exemplo.com/' 'https://api.exemplo.com/caminho' \
  'https://api.exemplo.com?x=1' 'https://a.com"</script><script>alert(1)</script>' 'https://a.com&b' 'https://a.com|b' 'https://a .com'; do
  gerar "$invalida" true
  conferir "origem recusada: $invalida" "$([ $? -eq 1 ]; echo $?)"
  conferir "nada gerado para: $invalida" "$([ ! -e "$TRABALHO/saida/index.html" ]; echo $?)"
done

for invalido in '' 'TRUE' 'sim' '1'; do
  gerar 'https://api.exemplo.com' "$invalido"
  conferir "login google recusado: '$invalido'" "$([ $? -eq 1 ]; echo $?)"
done

printf '<html></html>\n' > "$TRABALHO/paginas/catalogo/index.html"
gerar 'https://api.exemplo.com' true
conferir 'pagina sem marcador recusa a partida inteira' "$([ $? -eq 1 ]; echo $?)"
conferir 'nada gerado quando uma pagina nao tem marcador' "$([ ! -e "$TRABALHO/saida/index.html" ]; echo $?)"

mkdir -p "$TRABALHO/vazio"
UMBRA_WEB_API_URL='https://api.exemplo.com' UMBRA_WEB_LOGIN_GOOGLE=true sh "$SCRIPT" "$TRABALHO/vazio" "$TRABALHO/saida" 2>/dev/null
conferir 'diretorio sem pagina recusado' "$([ $? -eq 1 ]; echo $?)"

[ "$FALHAS" -eq 0 ]

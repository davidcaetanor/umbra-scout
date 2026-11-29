import base64
import hashlib
import re
import sys

cabecalhos, pagina = (open(caminho, encoding='utf-8').read() for caminho in sys.argv[1:3])

politica = next(
    (linha.split(':', 1)[1] for linha in cabecalhos.splitlines() if linha.lower().startswith('content-security-policy:')),
    None,
)
if politica is None:
    sys.exit('resposta sem Content-Security-Policy')

script_src = next((diretiva for diretiva in politica.split(';') if diretiva.strip().startswith('script-src')), '')
if "'unsafe-inline'" in script_src:
    sys.exit("script-src não pode ter 'unsafe-inline'")

autorizados = set(re.findall(r"'sha256-[A-Za-z0-9+/=]+'", script_src))
inline = re.findall(r'<script(?![^>]*(?:\ssrc=|\stype="application/json"))[^>]*>([\s\S]*?)</script>', pagina)
if not inline:
    sys.exit('página sem script inline do Angular; a conferência não provou nada')

faltando = [
    conteudo[:60]
    for conteudo in inline
    if f"'sha256-{base64.b64encode(hashlib.sha256(conteudo.encode('utf-8')).digest()).decode()}'" not in autorizados
]
if faltando:
    sys.exit(f'scripts inline sem hash na CSP: {faltando}')
print(f'CSP autoriza os {len(inline)} script(s) inline da página por hash')

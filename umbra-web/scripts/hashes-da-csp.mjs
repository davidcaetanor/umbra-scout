import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SAIDA = resolve(import.meta.dirname, '../dist/umbra-web');
const PAGINAS = join(SAIDA, 'browser');
const ARQUIVO_DOS_HASHES = join(SAIDA, 'csp-scripts.txt');
const SCRIPT_INLINE = /<script(?![^>]*(?:\ssrc=|\stype="application\/json"))[^>]*>([\s\S]*?)<\/script>/g;

function paginasEm(pasta) {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = join(pasta, item.name);
    if (item.isDirectory()) {
      return paginasEm(caminho);
    }
    return item.name.endsWith('.html') ? [caminho] : [];
  });
}

const hashes = new Set();
for (const pagina of paginasEm(PAGINAS)) {
  for (const [, conteudo] of readFileSync(pagina, 'utf8').matchAll(SCRIPT_INLINE)) {
    hashes.add(`'sha256-${createHash('sha256').update(conteudo, 'utf8').digest('base64')}'`);
  }
}

writeFileSync(ARQUIVO_DOS_HASHES, [...hashes].sort().join(' '));
console.log(`CSP: ${hashes.size} script(s) inline autorizado(s) por hash em ${ARQUIVO_DOS_HASHES}`);

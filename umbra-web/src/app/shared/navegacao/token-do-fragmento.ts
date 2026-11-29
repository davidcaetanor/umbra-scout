const PREFIXO_DO_TOKEN = '#token=';

export function tokenDoFragmento(fragmento: string): string | null {
  const token = fragmento.startsWith(PREFIXO_DO_TOKEN) ? fragmento.slice(PREFIXO_DO_TOKEN.length) : '';
  return token === '' ? null : token;
}

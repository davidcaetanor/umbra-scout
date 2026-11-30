export const CHAVE_DA_LEITURA_CLARA = 'umbra.privacidade.leitura-clara';

export function lerLeituraClara(armazenamento: Storage | null): boolean {
  try {
    return armazenamento?.getItem(CHAVE_DA_LEITURA_CLARA) === 'sim';
  } catch {
    return false;
  }
}

export function gravarLeituraClara(armazenamento: Storage | null, clara: boolean): void {
  try {
    if (clara) {
      armazenamento?.setItem(CHAVE_DA_LEITURA_CLARA, 'sim');
    } else {
      armazenamento?.removeItem(CHAVE_DA_LEITURA_CLARA);
    }
  } catch {
    return;
  }
}

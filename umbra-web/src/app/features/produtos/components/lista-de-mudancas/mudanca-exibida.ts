export type TomDoDestaque = 'promocao' | 'alta';

export interface DestaqueDaMudanca {
  readonly trecho: string;
  readonly tom: TomDoDestaque;
}

export interface MudancaExibida {
  readonly data: string;
  readonly texto: string;
  readonly destaque?: DestaqueDaMudanca | null;
  readonly menor: boolean;
}

export function inicioSemDestaque({ texto, destaque }: MudancaExibida): string {
  return destaque ? texto.slice(0, texto.length - destaque.trecho.length).trimEnd() : texto;
}

export interface DadosExibidos {
  readonly nome: string;
  readonly cep: string | null;
  readonly regiao: string | null;
  readonly membroDesde: string;
}

export interface DadosEditados {
  readonly nome: string;
  readonly cep: string | null;
}

export interface RecusaDeCampo {
  readonly campo: string;
  readonly mensagem: string;
}

export type EnvioDosDados =
  | { readonly tipo: 'parado' }
  | { readonly tipo: 'salvando' }
  | { readonly tipo: 'salvo' }
  | { readonly tipo: 'recusado'; readonly recusas: readonly RecusaDeCampo[] }
  | { readonly tipo: 'falhou'; readonly mensagem: string };

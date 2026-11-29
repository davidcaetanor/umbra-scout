export interface DadosDaConta {
  readonly nome: string;
  readonly email: string;
  readonly emailConfirmado: boolean;
  readonly regiao: string | null;
  readonly membroDesde: string;
}

export type ResultadoReenvio = 'enviado' | 'aguarde' | 'ja-confirmado' | 'falha';

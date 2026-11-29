import { ErroDeCampo } from '../../../core/erro';

export interface DadosDaConta {
  readonly nome: string;
  readonly email: string;
  readonly emailConfirmado: boolean;
  readonly cep: string | null;
  readonly regiao: string | null;
  readonly membroDesde: string;
}

export interface AlteracaoDosDados {
  readonly nome: string;
  readonly cep: string | null;
}

export type ResultadoDosDados =
  | { readonly tipo: 'ok'; readonly dados: DadosDaConta }
  | { readonly tipo: 'invalido'; readonly erros: readonly ErroDeCampo[] }
  | { readonly tipo: 'falha'; readonly mensagem: string };

export type ResultadoReenvio = 'enviado' | 'aguarde' | 'ja-confirmado' | 'falha';

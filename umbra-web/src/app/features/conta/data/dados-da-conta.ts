import { ErroDeCampo } from '../../../core/erro';

export interface DadosDaConta {
  readonly nome: string;
  readonly email: string;
  readonly emailConfirmado: boolean;
  readonly temSenha: boolean;
  readonly cep: string | null;
  readonly regiao: string | null;
  readonly membroDesde: string;
}

export interface AlteracaoDosDados {
  readonly nome: string;
  readonly cep: string | null;
}

export type RecusaOuFalha =
  | { readonly tipo: 'invalido'; readonly erros: readonly ErroDeCampo[] }
  | { readonly tipo: 'falha'; readonly mensagem: string };

export type ResultadoDosDados = { readonly tipo: 'ok'; readonly dados: DadosDaConta } | RecusaOuFalha;

export interface TrocaDeSenha {
  readonly senhaAtual: string;
  readonly novaSenha: string;
}

export type ResultadoDaTroca = { readonly tipo: 'ok' } | RecusaOuFalha;

export interface PedidoDeTrocaDeEmail {
  readonly novoEmail: string;
  readonly senhaAtual: string;
}

export type ResultadoDaExclusao =
  | { readonly tipo: 'ok' }
  | { readonly tipo: 'senha-recusada' }
  | { readonly tipo: 'falha'; readonly mensagem: string };

export type ResultadoDaDefinicao = 'enviado' | 'aguarde' | 'falha';

export type ResultadoReenvio = 'enviado' | 'aguarde' | 'ja-confirmado' | 'falha';

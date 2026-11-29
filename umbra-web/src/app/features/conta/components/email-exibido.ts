import { RecusaDeCampo } from './dados-exibidos';

export interface EmailExibido {
  readonly email: string;
  readonly emailConfirmado: boolean;
  readonly temSenha: boolean;
}

export interface TrocaDeEmailPedida {
  readonly novoEmail: string;
  readonly senhaAtual: string;
}

export type EnvioDaTrocaDeEmail =
  | { readonly tipo: 'parado' }
  | { readonly tipo: 'enviando' }
  | { readonly tipo: 'enviado'; readonly novoEmail: string }
  | { readonly tipo: 'recusado'; readonly recusas: readonly RecusaDeCampo[] }
  | { readonly tipo: 'falhou'; readonly mensagem: string };

export type SituacaoDoReenvio = 'parado' | 'enviando' | 'enviado' | 'aguarde' | 'ja-confirmado' | 'falha';

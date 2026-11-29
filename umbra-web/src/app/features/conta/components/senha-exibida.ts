import { RecusaDeCampo } from './dados-exibidos';

export interface TrocaPedida {
  readonly senhaAtual: string;
  readonly novaSenha: string;
}

export type EnvioDaSenha =
  | { readonly tipo: 'parado' }
  | { readonly tipo: 'salvando' }
  | { readonly tipo: 'recusado'; readonly recusas: readonly RecusaDeCampo[] }
  | { readonly tipo: 'falhou'; readonly mensagem: string };

export type PedidoDeDefinicao = 'parado' | 'enviando' | 'enviado' | 'aguarde' | 'falha';

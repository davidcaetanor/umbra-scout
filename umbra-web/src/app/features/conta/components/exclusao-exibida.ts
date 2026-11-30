export type EnvioDaExclusao =
  | { readonly tipo: 'parado' }
  | { readonly tipo: 'excluindo' }
  | { readonly tipo: 'senha-recusada' }
  | { readonly tipo: 'falhou'; readonly mensagem: string };

export type PedidoDeExclusaoPorLink = 'parado' | 'enviando' | 'enviado' | 'aguarde' | 'falha';

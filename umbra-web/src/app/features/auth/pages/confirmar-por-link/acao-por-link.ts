import { AcaoPorLink } from '../../data/auth.modelos';

export interface TextosDaAcao {
  readonly rota: string;
  readonly titulo: string;
  readonly explicacao: string;
  readonly botao: string;
  readonly botaoEmAndamento: string;
  readonly tituloDoSucesso: string;
  readonly sucesso: string;
  readonly conflito: string;
}

export const TEXTOS_DA_ACAO: Readonly<Record<AcaoPorLink, TextosDaAcao>> = {
  'troca-de-email': {
    rota: '/confirmar-troca-de-email',
    titulo: 'Confirmar novo email',
    explicacao: 'Depois da confirmação, a conta passa a entrar com este endereço e as sessões abertas terminam.',
    botao: 'Confirmar novo email',
    botaoEmAndamento: 'Confirmando…',
    tituloDoSucesso: 'Email trocado',
    sucesso: 'Entre de novo com o email novo.',
    conflito: 'Este email passou a ser usado por outra conta. Peça a troca para outro endereço.',
  },
};

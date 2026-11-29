import { AcaoPorLink } from '../../data/auth.modelos';

export interface TextosDaAcao {
  readonly rota: string;
  readonly titulo: string;
  readonly explicacao: string;
  readonly botao: string;
  readonly destrutiva: boolean;
  readonly botaoEmAndamento: string;
  readonly tituloDoSucesso: string;
  readonly sucesso: string;
  readonly destinoDoSucesso: string;
  readonly saidaDoSucesso: string;
  readonly conflito: string;
}

export const TEXTOS_DA_ACAO: Readonly<Record<AcaoPorLink, TextosDaAcao>> = {
  'troca-de-email': {
    rota: '/confirmar-troca-de-email',
    titulo: 'Confirmar novo email',
    explicacao: 'Depois da confirmação, a conta passa a entrar com este endereço e as sessões abertas terminam.',
    botao: 'Confirmar novo email',
    destrutiva: false,
    botaoEmAndamento: 'Confirmando…',
    tituloDoSucesso: 'Email trocado',
    sucesso: 'Entre de novo com o email novo.',
    destinoDoSucesso: '/entrar',
    saidaDoSucesso: 'Entrar',
    conflito: 'Este email passou a ser usado por outra conta. Peça a troca para outro endereço.',
  },
  exclusao: {
    rota: '/confirmar-exclusao',
    titulo: 'Excluir sua conta',
    explicacao: 'A conta, o CEP e os monitoramentos serão apagados. Não dá para desfazer.',
    botao: 'Excluir para sempre',
    destrutiva: true,
    botaoEmAndamento: 'Excluindo…',
    tituloDoSucesso: 'Conta excluída',
    sucesso: 'Seus dados foram apagados.',
    destinoDoSucesso: '/',
    saidaDoSucesso: 'Ir para o início',
    conflito: 'Não foi possível excluir agora. Tente de novo em instantes.',
  },
};

import { Injectable, inject } from '@angular/core';
import { Api } from '../../../api/api';
import { atualizarDadosDaConta } from '../../../api/fn/usuario/atualizar-dados-da-conta';
import { buscarUsuarioAtual } from '../../../api/fn/usuario/buscar-usuario-atual';
import { pedirDefinicaoDeSenha } from '../../../api/fn/usuario/pedir-definicao-de-senha';
import { excluirConta } from '../../../api/fn/usuario/excluir-conta';
import { pedirExclusaoPorLink } from '../../../api/fn/usuario/pedir-exclusao-por-link';
import { pedirTrocaDeEmail } from '../../../api/fn/usuario/pedir-troca-de-email';
import { trocarSenha } from '../../../api/fn/usuario/trocar-senha';
import { reenviarConfirmacaoDeEmail } from '../../../api/fn/usuario/reenviar-confirmacao-de-email';
import { UsuarioResponse } from '../../../api/models/usuario-response';
import { TipoDeErro, casoDe, mensagemDoCaso } from '../../../core/erro';
import { SessaoService } from '../../../core/sessao';
import { dataPorExtenso } from '../../../shared/formatacao/data-por-extenso';
import {
  AlteracaoDosDados,
  DadosDaConta,
  PedidoDeTrocaDeEmail,
  ResultadoDaTroca,
  ResultadoDosDados,
  RecusaOuFalha,
  ResultadoDaDefinicao,
  ResultadoDaExclusao,
  ResultadoReenvio,
  TrocaDeSenha,
} from './dados-da-conta';

const EMAIL_EM_USO: RecusaOuFalha = {
  tipo: 'invalido',
  erros: [{ campo: 'novoEmail', mensagem: 'já é usado por outra conta' }],
};
const MENSAGEM_DE_FALHA = 'Não foi possível salvar agora. Tente de novo em instantes.';

const RESULTADO_DO_REENVIO: Partial<Record<TipoDeErro, ResultadoReenvio>> = {
  'muitas-tentativas': 'aguarde',
  conflito: 'ja-confirmado',
};

@Injectable({ providedIn: 'root' })
export class ContaService {
  private readonly api = inject(Api);
  private readonly sessao = inject(SessaoService);

  async carregar(): Promise<DadosDaConta> {
    return paraDadosDaConta(await this.api.invoke(buscarUsuarioAtual));
  }

  async atualizarDados(alteracao: AlteracaoDosDados): Promise<ResultadoDosDados> {
    try {
      const resposta = await this.api.invoke(atualizarDadosDaConta, {
        body: { nomeExibicao: alteracao.nome, cep: alteracao.cep },
      });
      this.sessao.atualizarUsuario(resposta);
      return { tipo: 'ok', dados: paraDadosDaConta(resposta) };
    } catch (erro) {
      return recusaOuFalha(erro);
    }
  }

  async trocarSenha(troca: TrocaDeSenha): Promise<ResultadoDaTroca> {
    try {
      await this.api.invoke(trocarSenha, { body: troca });
      this.sessao.sair();
      return { tipo: 'ok' };
    } catch (erro) {
      return recusaOuFalha(erro);
    }
  }

  async pedirTrocaDeEmail(pedido: PedidoDeTrocaDeEmail): Promise<ResultadoDaTroca> {
    try {
      await this.api.invoke(pedirTrocaDeEmail, { body: pedido });
      return { tipo: 'ok' };
    } catch (erro) {
      return casoDe(erro).tipo === 'conflito' ? EMAIL_EM_USO : recusaOuFalha(erro);
    }
  }

  async excluirConta(senhaAtual: string): Promise<ResultadoDaExclusao> {
    try {
      await this.api.invoke(excluirConta, { body: { senhaAtual } });
      this.sessao.sair();
      return { tipo: 'ok' };
    } catch (erro) {
      const caso = casoDe(erro);
      return caso.tipo === 'invalido'
        ? { tipo: 'senha-recusada' }
        : { tipo: 'falha', mensagem: mensagemDoCaso(caso) ?? MENSAGEM_DE_FALHA };
    }
  }

  async pedirExclusaoPorLink(): Promise<ResultadoDaDefinicao> {
    try {
      await this.api.invoke(pedirExclusaoPorLink);
      return 'enviado';
    } catch (erro) {
      return casoDe(erro).tipo === 'muitas-tentativas' ? 'aguarde' : 'falha';
    }
  }

  async pedirDefinicaoDeSenha(): Promise<ResultadoDaDefinicao> {
    try {
      await this.api.invoke(pedirDefinicaoDeSenha);
      return 'enviado';
    } catch (erro) {
      return casoDe(erro).tipo === 'muitas-tentativas' ? 'aguarde' : 'falha';
    }
  }

  async reenviarConfirmacao(): Promise<ResultadoReenvio> {
    try {
      await this.api.invoke(reenviarConfirmacaoDeEmail);
      return 'enviado';
    } catch (erro) {
      const resultado = RESULTADO_DO_REENVIO[casoDe(erro).tipo] ?? 'falha';
      if (resultado === 'ja-confirmado') {
        this.sessao.marcarEmailConfirmado();
      }
      return resultado;
    }
  }
}

function paraDadosDaConta(usuario: UsuarioResponse): DadosDaConta {
  return {
    nome: usuario.nomeExibicao,
    email: usuario.email,
    emailConfirmado: usuario.emailConfirmado,
    temSenha: usuario.temSenha,
    cep: usuario.cep ?? null,
    regiao: usuario.cidade && usuario.uf ? `${usuario.cidade}/${usuario.uf}` : null,
    membroDesde: dataPorExtenso(usuario.criadoEm),
  };
}

function recusaOuFalha(erro: unknown): RecusaOuFalha {
  const caso = casoDe(erro);
  if (caso.tipo === 'invalido') {
    return { tipo: 'invalido', erros: caso.campos };
  }
  return { tipo: 'falha', mensagem: mensagemDoCaso(caso) ?? MENSAGEM_DE_FALHA };
}

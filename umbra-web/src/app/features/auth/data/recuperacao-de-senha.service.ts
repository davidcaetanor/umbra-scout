import { Injectable, inject } from '@angular/core';
import { Api } from '../../../api/api';
import { esqueciASenha } from '../../../api/fn/autenticacao/esqueci-a-senha';
import { redefinirSenha } from '../../../api/fn/autenticacao/redefinir-senha';
import { CasoDeErro, casoDe } from '../../../core/erro';
import { SessaoService } from '../../../core/sessao';
import { ResultadoDaRedefinicao, ResultadoDoPedidoDeLink } from './auth.modelos';

const CAMPO_DA_SENHA = 'novaSenha';

@Injectable({ providedIn: 'root' })
export class RecuperacaoDeSenhaService {
  private readonly api = inject(Api);
  private readonly sessao = inject(SessaoService);

  async pedirLink(email: string): Promise<ResultadoDoPedidoDeLink> {
    try {
      await this.api.invoke(esqueciASenha, { body: { email } });
      return 'enviado';
    } catch (erro) {
      return casoDe(erro).tipo === 'muitas-tentativas' ? 'aguarde' : 'falha';
    }
  }

  async redefinir(token: string, novaSenha: string): Promise<ResultadoDaRedefinicao> {
    try {
      await this.api.invoke(redefinirSenha, { body: { token, novaSenha } });
      this.sessao.sair();
      return 'redefinida';
    } catch (erro) {
      return resultadoDaRecusa(casoDe(erro));
    }
  }
}

function resultadoDaRecusa(caso: CasoDeErro): ResultadoDaRedefinicao {
  switch (caso.tipo) {
    case 'invalido':
      return caso.campos.some(({ campo }) => campo === CAMPO_DA_SENHA) ? 'senha-recusada' : 'recusado';
    case 'muitas-tentativas':
      return 'aguarde';
    default:
      return 'falha';
  }
}

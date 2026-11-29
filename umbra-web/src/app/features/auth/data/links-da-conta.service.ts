import { Injectable, inject } from '@angular/core';
import { Api } from '../../../api/api';
import { confirmarTrocaDeEmail } from '../../../api/fn/autenticacao/confirmar-troca-de-email';
import { excluirContaPorLink } from '../../../api/fn/autenticacao/excluir-conta-por-link';
import { TipoDeErro, casoDe } from '../../../core/erro';
import { SessaoService } from '../../../core/sessao';
import { AcaoPorLink, ResultadoDoLink } from './auth.modelos';

const RESULTADO_DA_RECUSA: Partial<Record<TipoDeErro, ResultadoDoLink>> = {
  invalido: 'recusado',
  conflito: 'conflito',
  'muitas-tentativas': 'aguarde',
};

@Injectable({ providedIn: 'root' })
export class LinksDaContaService {
  private readonly api = inject(Api);
  private readonly sessao = inject(SessaoService);

  async confirmar(acao: AcaoPorLink, token: string): Promise<ResultadoDoLink> {
    try {
      await this.executar(acao, token);
      this.sessao.sair();
      return 'confirmado';
    } catch (erro) {
      return RESULTADO_DA_RECUSA[casoDe(erro).tipo] ?? 'falha';
    }
  }

  private async executar(acao: AcaoPorLink, token: string): Promise<void> {
    switch (acao) {
      case 'troca-de-email':
        await this.api.invoke(confirmarTrocaDeEmail, { body: { token } });
        return;
      case 'exclusao':
        await this.api.invoke(excluirContaPorLink, { body: { token } });
        return;
    }
  }
}

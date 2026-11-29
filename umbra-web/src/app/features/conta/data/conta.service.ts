import { Injectable, inject } from '@angular/core';
import { Api } from '../../../api/api';
import { buscarUsuarioAtual } from '../../../api/fn/usuario/buscar-usuario-atual';
import { reenviarConfirmacaoDeEmail } from '../../../api/fn/usuario/reenviar-confirmacao-de-email';
import { UsuarioResponse } from '../../../api/models/usuario-response';
import { TipoDeErro, casoDe } from '../../../core/erro';
import { SessaoService } from '../../../core/sessao';
import { dataPorExtenso } from '../../../shared/formatacao/data-por-extenso';
import { DadosDaConta, ResultadoReenvio } from './dados-da-conta';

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
    regiao: usuario.cidade && usuario.uf ? `${usuario.cidade}/${usuario.uf}` : null,
    membroDesde: dataPorExtenso(usuario.criadoEm),
  };
}

import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { carregarEstado } from '../../../../core/erro';
import { MOTIVO_SENHA_ALTERADA } from '../../../../core/sessao';
import { FrasesEmLinhasPipe } from '../../../../shared/formatacao/frases-em-linhas.pipe';
import { EstadoDoBloco, dadosDe } from '../../../../shared/ui/estado-do-bloco/estado-do-bloco';
import { EstadoDoBlocoComponent } from '../../../../shared/ui/estado-do-bloco/estado-do-bloco.component';
import { DadosDaContaComponent } from '../../components/dados-da-conta/dados-da-conta.component';
import { DadosEditados, EnvioDosDados } from '../../components/dados-exibidos';
import { SenhaDaContaComponent } from '../../components/senha-da-conta/senha-da-conta.component';
import { EnvioDaSenha, PedidoDeDefinicao, TrocaPedida } from '../../components/senha-exibida';
import { DadosDaConta, ResultadoReenvio } from '../../data/dados-da-conta';
import { ContaService } from '../../data/conta.service';

const MENSAGEM_DO_REENVIO: Partial<Record<string, string>> = {
  enviado: 'Link enviado. Confira também a caixa de spam.',
  aguarde: 'Aguarde alguns minutos para pedir outro link.',
  falha: 'Não foi possível enviar agora. Tente de novo em instantes.',
};

@Component({
  selector: 'umbra-minha-conta-page',
  imports: [DadosDaContaComponent, EstadoDoBlocoComponent, FrasesEmLinhasPipe, SenhaDaContaComponent],
  templateUrl: './minha-conta.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MinhaContaPage implements OnInit {
  private readonly conta = inject(ContaService);
  private readonly router = inject(Router);

  protected readonly estado = signal<EstadoDoBloco<DadosDaConta>>({ tipo: 'carregando' });
  protected readonly dados = computed(() => dadosDe(this.estado()));
  protected readonly pedidoDeDefinicao = signal<PedidoDeDefinicao>('parado');
  protected readonly envioDaSenha = signal<EnvioDaSenha>({ tipo: 'parado' });
  protected readonly envioDosDados = signal<EnvioDosDados>({ tipo: 'parado' });
  protected readonly reenvio = signal<'parado' | 'enviando' | ResultadoReenvio>('parado');
  protected readonly mensagemDoReenvio = computed(() => MENSAGEM_DO_REENVIO[this.reenvio()] ?? null);

  ngOnInit(): void {
    void this.carregar();
  }

  protected async reenviar(): Promise<void> {
    if (this.reenvio() === 'enviando') {
      return;
    }
    this.reenvio.set('enviando');
    const resultado = await this.conta.reenviarConfirmacao();
    this.reenvio.set(resultado);
    if (resultado === 'ja-confirmado') {
      this.estado.update((estado) =>
        estado.tipo === 'sucesso' ? { tipo: 'sucesso', dados: { ...estado.dados, emailConfirmado: true } } : estado,
      );
    }
  }

  protected async salvarDados(alteracao: DadosEditados): Promise<void> {
    this.envioDosDados.set({ tipo: 'salvando' });
    const resultado = await this.conta.atualizarDados(alteracao);
    switch (resultado.tipo) {
      case 'ok':
        this.estado.set({ tipo: 'sucesso', dados: resultado.dados });
        this.envioDosDados.set({ tipo: 'salvo' });
        return;
      case 'invalido':
        this.envioDosDados.set({ tipo: 'recusado', recusas: resultado.erros });
        return;
      case 'falha':
        this.envioDosDados.set({ tipo: 'falhou', mensagem: resultado.mensagem });
        return;
    }
  }

  protected async trocarSenha(troca: TrocaPedida): Promise<void> {
    this.envioDaSenha.set({ tipo: 'salvando' });
    const resultado = await this.conta.trocarSenha(troca);
    switch (resultado.tipo) {
      case 'ok':
        await this.router.navigate(['/entrar'], { queryParams: { motivo: MOTIVO_SENHA_ALTERADA } });
        return;
      case 'invalido':
        this.envioDaSenha.set({ tipo: 'recusado', recusas: resultado.erros });
        return;
      case 'falha':
        this.envioDaSenha.set({ tipo: 'falhou', mensagem: resultado.mensagem });
        return;
    }
  }

  protected async pedirDefinicao(): Promise<void> {
    if (this.pedidoDeDefinicao() === 'enviando') {
      return;
    }
    this.pedidoDeDefinicao.set('enviando');
    this.pedidoDeDefinicao.set(await this.conta.pedirDefinicaoDeSenha());
  }

  protected async carregar(): Promise<void> {
    this.estado.set({ tipo: 'carregando' });
    this.estado.set(await carregarEstado(() => this.conta.carregar()));
  }
}

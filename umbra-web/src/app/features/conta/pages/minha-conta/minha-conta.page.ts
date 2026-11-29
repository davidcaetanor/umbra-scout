import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { carregarEstado } from '../../../../core/erro';
import { AvisoService } from '../../../../shared/ui/aviso/aviso.service';
import { MOTIVO_SENHA_ALTERADA } from '../../../../core/sessao';
import { EstadoDoBloco, dadosDe } from '../../../../shared/ui/estado-do-bloco/estado-do-bloco';
import { EstadoDoBlocoComponent } from '../../../../shared/ui/estado-do-bloco/estado-do-bloco.component';
import { DadosDaContaComponent } from '../../components/dados-da-conta/dados-da-conta.component';
import { DadosEditados, EnvioDosDados } from '../../components/dados-exibidos';
import { EmailDaContaComponent } from '../../components/email-da-conta/email-da-conta.component';
import { EnvioDaTrocaDeEmail, SituacaoDoReenvio, TrocaDeEmailPedida } from '../../components/email-exibido';
import { ExclusaoDaContaComponent } from '../../components/exclusao-da-conta/exclusao-da-conta.component';
import { EnvioDaExclusao, PedidoDeExclusaoPorLink } from '../../components/exclusao-exibida';
import { SenhaDaContaComponent } from '../../components/senha-da-conta/senha-da-conta.component';
import { EnvioDaSenha, PedidoDeDefinicao, TrocaPedida } from '../../components/senha-exibida';
import { DadosDaConta } from '../../data/dados-da-conta';
import { ContaService } from '../../data/conta.service';

@Component({
  selector: 'umbra-minha-conta-page',
  imports: [DadosDaContaComponent, EmailDaContaComponent, EstadoDoBlocoComponent, ExclusaoDaContaComponent, SenhaDaContaComponent],
  templateUrl: './minha-conta.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MinhaContaPage implements OnInit {
  private readonly conta = inject(ContaService);
  private readonly router = inject(Router);
  private readonly avisos = inject(AvisoService);

  protected readonly estado = signal<EstadoDoBloco<DadosDaConta>>({ tipo: 'carregando' });
  protected readonly dados = computed(() => dadosDe(this.estado()));
  protected readonly pedidoDeDefinicao = signal<PedidoDeDefinicao>('parado');
  protected readonly envioDaSenha = signal<EnvioDaSenha>({ tipo: 'parado' });
  protected readonly envioDosDados = signal<EnvioDosDados>({ tipo: 'parado' });
  protected readonly envioDoEmail = signal<EnvioDaTrocaDeEmail>({ tipo: 'parado' });
  protected readonly envioDaExclusao = signal<EnvioDaExclusao>({ tipo: 'parado' });
  protected readonly pedidoDeExclusaoPorLink = signal<PedidoDeExclusaoPorLink>('parado');
  protected readonly reenvio = signal<SituacaoDoReenvio>('parado');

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

  protected async trocarEmail(pedido: TrocaDeEmailPedida): Promise<void> {
    this.envioDoEmail.set({ tipo: 'enviando' });
    const resultado = await this.conta.pedirTrocaDeEmail(pedido);
    switch (resultado.tipo) {
      case 'ok':
        this.envioDoEmail.set({ tipo: 'enviado', novoEmail: pedido.novoEmail });
        return;
      case 'invalido':
        this.envioDoEmail.set({ tipo: 'recusado', recusas: resultado.erros });
        return;
      case 'falha':
        this.envioDoEmail.set({ tipo: 'falhou', mensagem: resultado.mensagem });
        return;
    }
  }

  protected async excluirConta(senhaAtual: string): Promise<void> {
    this.envioDaExclusao.set({ tipo: 'excluindo' });
    const resultado = await this.conta.excluirConta(senhaAtual);
    switch (resultado.tipo) {
      case 'ok':
        this.avisos.mostrar('Conta excluída.', 'tranquilo');
        await this.router.navigateByUrl('/');
        return;
      case 'senha-recusada':
        this.envioDaExclusao.set({ tipo: 'senha-recusada' });
        return;
      case 'falha':
        this.envioDaExclusao.set({ tipo: 'falhou', mensagem: resultado.mensagem });
        return;
    }
  }

  protected async pedirExclusaoPorLink(): Promise<void> {
    if (this.pedidoDeExclusaoPorLink() === 'enviando') {
      return;
    }
    this.pedidoDeExclusaoPorLink.set('enviando');
    this.pedidoDeExclusaoPorLink.set(await this.conta.pedirExclusaoPorLink());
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

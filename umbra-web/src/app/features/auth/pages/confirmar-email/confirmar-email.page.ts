import { DOCUMENT, Location, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessaoService } from '../../../../core/sessao';
import { FrasesEmLinhasPipe } from '../../../../shared/formatacao/frases-em-linhas.pipe';
import { BalaoFalaComponent } from '../../../../shared/mascote/balao-fala.component';
import { MascoteComponent } from '../../../../shared/mascote/mascote.component';
import { AvisoDeFormularioComponent } from '../../../../shared/formulario/aviso/aviso-de-formulario.component';
import { ResultadoConfirmacao } from '../../data/auth.modelos';
import { AuthService } from '../../data/auth.service';

export const ROTA_DA_CONFIRMACAO = '/confirmar-email';

type EstadoDaConfirmacao = 'pronto' | 'confirmando' | ResultadoConfirmacao;

const PREFIXO_DO_TOKEN = '#token=';

@Component({
  selector: 'umbra-confirmar-email-page',
  imports: [FrasesEmLinhasPipe, NgTemplateOutlet, RouterLink, AvisoDeFormularioComponent, BalaoFalaComponent, MascoteComponent],
  templateUrl: './confirmar-email.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmarEmailPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly sessao = inject(SessaoService);
  private readonly documento = inject(DOCUMENT);
  private readonly location = inject(Location);

  private token: string | null = null;

  protected readonly estado = signal<EstadoDaConfirmacao>('pronto');
  protected readonly autenticado = this.sessao.autenticado;
  protected readonly semLink = signal(false);
  protected readonly recusado = computed(() => this.semLink() || this.estado() === 'recusado');

  ngOnInit(): void {
    const fragmento = this.documento.defaultView?.location.hash ?? '';
    this.token = fragmento.startsWith(PREFIXO_DO_TOKEN) ? fragmento.slice(PREFIXO_DO_TOKEN.length) : null;
    this.location.replaceState(ROTA_DA_CONFIRMACAO);
    this.semLink.set(!this.token);
  }

  protected async confirmar(): Promise<void> {
    if (this.token === null || this.estado() === 'confirmando') {
      return;
    }
    this.estado.set('confirmando');
    this.estado.set(await this.auth.confirmarEmail(this.token));
  }
}

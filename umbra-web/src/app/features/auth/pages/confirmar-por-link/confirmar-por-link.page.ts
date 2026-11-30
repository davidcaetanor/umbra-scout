import { DOCUMENT, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FrasesEmLinhasPipe } from '../../../../shared/formatacao/frases-em-linhas.pipe';
import { AvisoDeFormularioComponent } from '../../../../shared/formulario/aviso/aviso-de-formulario.component';
import { tokenDoFragmento } from '../../../../shared/navegacao/token-do-fragmento';
import { MolduraEntradaComponent } from '../../components/moldura-entrada/moldura-entrada.component';
import { AcaoPorLink, ResultadoDoLink } from '../../data/auth.modelos';
import { LinksDaContaService } from '../../data/links-da-conta.service';
import { TEXTOS_DA_ACAO } from './acao-por-link';

type EstadoDoLink = 'pronto' | 'confirmando' | ResultadoDoLink;

// O token chega no fragmento e sai da barra antes de qualquer pedido; a ação só acontece no clique, porque filtros de
// email abrem links com navegador real.
@Component({
  selector: 'umbra-confirmar-por-link-page',
  imports: [AvisoDeFormularioComponent, FrasesEmLinhasPipe, MolduraEntradaComponent, RouterLink],
  templateUrl: './confirmar-por-link.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmarPorLinkPage implements OnInit {
  private readonly links = inject(LinksDaContaService);
  private readonly documento = inject(DOCUMENT);
  private readonly location = inject(Location);

  readonly acao = input.required<AcaoPorLink>();

  private token: string | null = null;

  protected readonly textos = computed(() => TEXTOS_DA_ACAO[this.acao()]);
  protected readonly estado = signal<EstadoDoLink>('pronto');
  protected readonly semLink = signal(false);
  protected readonly recusado = computed(() => this.semLink() || this.estado() === 'recusado');

  ngOnInit(): void {
    this.token = tokenDoFragmento(this.documento.defaultView?.location.hash ?? '');
    this.location.replaceState(this.textos().rota);
    this.semLink.set(this.token === null);
  }

  protected async confirmar(): Promise<void> {
    if (this.token === null || this.estado() === 'confirmando') {
      return;
    }
    this.estado.set('confirmando');
    this.estado.set(await this.links.confirmar(this.acao(), this.token));
  }
}

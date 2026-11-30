import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { ID_CONTEUDO_PRINCIPAL } from '../../navegacao/foco-na-troca-de-rota';

export const TELAS_ANTES_DO_BOTAO = 1.5;

@Component({
  selector: 'umbra-voltar-ao-topo',
  templateUrl: './voltar-ao-topo.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VoltarAoTopoComponent {
  private readonly documento = inject(DOCUMENT);
  protected readonly visivel = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const janela = this.documento.defaultView;
      if (!janela) {
        return;
      }
      const medir = () => this.visivel.set(janela.scrollY > janela.innerHeight * TELAS_ANTES_DO_BOTAO);
      janela.addEventListener('scroll', medir, { passive: true });
      destroyRef.onDestroy(() => janela.removeEventListener('scroll', medir));
      medir();
    });
  }

  protected voltar(): void {
    const janela = this.documento.defaultView;
    const reduzido = janela?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? true;
    janela?.scrollTo({ top: 0, behavior: reduzido ? 'auto' : 'smooth' });
    const titulo =
      this.documento.querySelector<HTMLElement>(`#${ID_CONTEUDO_PRINCIPAL} h1`) ??
      this.documento.getElementById(ID_CONTEUDO_PRINCIPAL);
    if (titulo) {
      titulo.setAttribute('tabindex', '-1');
      titulo.focus({ preventScroll: true });
    }
  }
}

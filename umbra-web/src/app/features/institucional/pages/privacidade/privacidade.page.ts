import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

export const LINKEDIN_DO_AUTOR = 'https://www.linkedin.com/in/davidcaettano/';

export const CANAL_DO_TITULAR = 'avisos@umbra.davidcaetano.tech';

export const SECOES_DA_POLITICA = [
  { id: 'quem-cuida', rotulo: 'Quem cuida' },
  { id: 'dados-guardados', rotulo: 'Dados guardados' },
  { id: 'para-que-usamos', rotulo: 'Para que usamos' },
  { id: 'compartilhamento', rotulo: 'Com quem compartilhamos' },
  { id: 'fora-do-brasil', rotulo: 'Fora do Brasil' },
  { id: 'por-quanto-tempo', rotulo: 'Por quanto tempo' },
  { id: 'seguranca', rotulo: 'Segurança' },
  { id: 'seus-direitos', rotulo: 'Seus direitos' },
  { id: 'cookies', rotulo: 'Cookies' },
  { id: 'idade-minima', rotulo: 'Idade mínima' },
  { id: 'mudancas', rotulo: 'Mudanças' },
] as const;

@Component({
  selector: 'umbra-privacidade-page',
  imports: [RouterLink],
  templateUrl: './privacidade.page.html',
  styleUrl: './privacidade.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacidadePage {
  protected readonly secoes = SECOES_DA_POLITICA;
  protected readonly canal = CANAL_DO_TITULAR;
  protected readonly linkedin = LINKEDIN_DO_AUTOR;
  protected readonly secaoAtual = signal<string>(SECOES_DA_POLITICA[0].id);

  constructor() {
    const elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') {
        return;
      }
      const observador = new IntersectionObserver(
        (entradas) => {
          const visivel = entradas.find((entrada) => entrada.isIntersecting);
          if (visivel) {
            this.secaoAtual.set(visivel.target.id);
          }
        },
        { rootMargin: '-20% 0px -70% 0px' },
      );
      elemento.querySelectorAll('section[id]').forEach((secao) => observador.observe(secao));
      destroyRef.onDestroy(() => observador.disconnect());
    });
  }
}

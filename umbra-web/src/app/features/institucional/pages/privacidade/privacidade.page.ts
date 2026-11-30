import { DOCUMENT, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { AcompanhamentoDeSecao } from './acompanhamento-de-secao';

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

const CAMINHO = '/privacidade';

@Component({
  selector: 'umbra-privacidade-page',
  templateUrl: './privacidade.page.html',
  styleUrl: './privacidade.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacidadePage {
  private readonly location = inject(Location);
  private acompanhamento: AcompanhamentoDeSecao | undefined;

  protected readonly caminho = CAMINHO;
  protected readonly secoes = SECOES_DA_POLITICA;
  protected readonly canal = CANAL_DO_TITULAR;
  protected readonly linkedin = LINKEDIN_DO_AUTOR;
  protected readonly secaoAtual = signal<string>(SECOES_DA_POLITICA[0].id);

  constructor() {
    const elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const janela = inject(DOCUMENT).defaultView;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (!janela) {
        return;
      }
      const secoes = [...elemento.querySelectorAll<HTMLElement>('section[id]')];
      const acompanhamento = new AcompanhamentoDeSecao(janela, secoes, (id) => this.secaoAtual.set(id));
      this.acompanhamento = acompanhamento;
      destroyRef.onDestroy(() => acompanhamento.encerrar());
      const indicada = janela.location.hash.slice(1);
      if (secoes.some((secao) => secao.id === indicada)) {
        acompanhamento.irPara(indicada);
      }
    });
  }

  protected irPara(evento: MouseEvent, id: string): void {
    if (!this.acompanhamento || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.button !== 0) {
      return;
    }
    evento.preventDefault();
    this.location.replaceState(`${CAMINHO}#${id}`);
    this.acompanhamento.irPara(id);
  }
}

import { Directive, TemplateRef, ViewContainerRef, effect, inject } from '@angular/core';
import { NavegadorAssumiu } from './navegador-assumiu';

@Directive({ selector: '[umbraZonaDaSessao]' })
export class ZonaDaSessaoDirective {
  constructor() {
    const modelo = inject(TemplateRef);
    const vista = inject(ViewContainerRef);
    const assumiu = inject(NavegadorAssumiu).assumiu;
    effect(() => {
      if (assumiu() && vista.length === 0) {
        vista.createEmbeddedView(modelo);
      }
    });
  }
}

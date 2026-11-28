import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { DirecaoMascote, EstadoMascote } from './estado-mascote';
import { poseDe } from './poses';

@Injectable({ providedIn: 'root' })
export class PreCarregamentoDaPose {
  private readonly documento = inject(DOCUMENT);
  private readonly pedidas = new Set<string>();

  preCarregar(estado: EstadoMascote, direcao: DirecaoMascote = 'south'): void {
    const arquivo = poseDe(estado, direcao).arquivo;
    if (this.pedidas.has(arquivo)) {
      return;
    }
    this.pedidas.add(arquivo);
    const link = this.documento.createElement('link');
    link.setAttribute('rel', 'preload');
    link.setAttribute('as', 'image');
    link.setAttribute('href', arquivo);
    link.setAttribute('fetchpriority', 'high');
    this.documento.head.appendChild(link);
  }
}

import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, afterNextRender, inject, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NavegadorAssumiu {
  private readonly estado = signal(false);

  readonly assumiu = this.estado.asReadonly();

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      afterNextRender(() => this.estado.set(true));
    }
  }
}

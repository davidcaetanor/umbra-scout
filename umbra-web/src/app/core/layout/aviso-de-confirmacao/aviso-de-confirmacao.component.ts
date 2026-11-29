import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { SessaoService } from '../../sessao';

const CHAVE_DO_DISPENSADO = 'umbra.aviso-de-confirmacao.dispensado';
const ROTAS_SEM_AVISO = ['/conta', '/confirmar-email'];

function caminhoDe(url: string): string {
  return url.split(/[?#]/)[0] || '/';
}

@Component({
  selector: 'umbra-aviso-de-confirmacao',
  imports: [RouterLink],
  templateUrl: './aviso-de-confirmacao.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvisoDeConfirmacaoComponent {
  private readonly sessao = inject(SessaoService);
  private readonly router = inject(Router);
  private readonly armazenamento = inject(DOCUMENT).defaultView?.sessionStorage ?? null;

  private readonly dispensado = signal(this.lerDispensado());
  private readonly caminho = toSignal(
    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map((evento) => caminhoDe(evento.urlAfterRedirects)),
    ),
    { initialValue: caminhoDe(this.router.url) },
  );

  protected readonly visivel = computed(
    () =>
      this.sessao.usuario()?.emailConfirmado === false &&
      !this.dispensado() &&
      !ROTAS_SEM_AVISO.includes(this.caminho()),
  );

  protected dispensar(): void {
    this.dispensado.set(true);
    try {
      this.armazenamento?.setItem(CHAVE_DO_DISPENSADO, '1');
    } catch {
      return;
    }
  }

  private lerDispensado(): boolean {
    try {
      return this.armazenamento?.getItem(CHAVE_DO_DISPENSADO) === '1';
    } catch {
      return false;
    }
  }
}

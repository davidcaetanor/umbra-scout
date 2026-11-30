import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { MudancaExibida, inicioSemDestaque } from './mudanca-exibida';
import { MUDANCAS_NA_LISTA_COMPLETA, resumoDasMudancas } from './resumo-das-mudancas';

@Component({
  selector: 'umbra-lista-de-mudancas',
  templateUrl: './lista-de-mudancas.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col items-start gap-2' },
})
export class ListaDeMudancasComponent {
  readonly mudancas = input.required<readonly MudancaExibida[]>();
  protected readonly separador = ': ';
  protected readonly expandida = signal(false);
  protected readonly resumo = computed(() => resumoDasMudancas(this.mudancas()));
  protected readonly completa = computed(() => resumoDasMudancas(this.mudancas(), MUDANCAS_NA_LISTA_COMPLETA));
  protected readonly visiveis = computed(() => (this.expandida() ? this.completa() : this.resumo()));
  protected readonly rotuloDeExpandir = computed(() =>
    this.completa().length < this.mudancas().length ? `Ver mais (${this.completa().length})` : `Ver todas (${this.mudancas().length})`,
  );
  protected readonly temMais = computed(() => this.completa().length > this.resumo().length);

  protected readonly inicioDoTexto = inicioSemDestaque;

  protected alternar(): void {
    this.expandida.update((atual) => !atual);
  }
}

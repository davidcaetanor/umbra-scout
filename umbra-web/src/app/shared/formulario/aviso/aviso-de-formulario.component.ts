import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type TipoDeAviso = 'informacao' | 'erro';

@Component({
  selector: 'umbra-aviso-de-formulario',
  templateUrl: './aviso-de-formulario.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.role]': "tipo() === 'erro' ? 'alert' : 'status'", class: 'block' },
})
export class AvisoDeFormularioComponent {
  readonly tipo = input<TipoDeAviso>('informacao');
}

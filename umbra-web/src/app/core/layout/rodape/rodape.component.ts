import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'umbra-rodape',
  imports: [RouterLink],
  templateUrl: './rodape.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RodapeComponent {}

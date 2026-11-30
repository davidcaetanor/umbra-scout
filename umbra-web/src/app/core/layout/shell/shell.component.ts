import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisoComponent } from '../../../shared/ui/aviso/aviso.component';
import { AvisoDeConfirmacaoComponent } from '../aviso-de-confirmacao/aviso-de-confirmacao.component';
import { BarraInferiorComponent } from '../barra-inferior/barra-inferior.component';
import { CabecalhoComponent } from '../cabecalho/cabecalho.component';
import { RodapeComponent } from '../rodape/rodape.component';
import { VoltarAoTopoComponent } from '../voltar-ao-topo/voltar-ao-topo.component';
import { ID_CONTEUDO_PRINCIPAL } from '../../navegacao/foco-na-troca-de-rota';

@Component({
  selector: 'umbra-shell',
  imports: [RouterOutlet, CabecalhoComponent, AvisoDeConfirmacaoComponent, BarraInferiorComponent, RodapeComponent, VoltarAoTopoComponent, AvisoComponent],
  templateUrl: './shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellComponent {
  protected readonly idConteudo = ID_CONTEUDO_PRINCIPAL;
}

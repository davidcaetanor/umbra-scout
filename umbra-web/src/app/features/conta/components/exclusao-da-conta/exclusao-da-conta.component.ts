import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FrasesEmLinhasPipe } from '../../../../shared/formatacao/frases-em-linhas.pipe';
import { AvisoDeFormularioComponent } from '../../../../shared/formulario/aviso/aviso-de-formulario.component';
import { CampoComponent } from '../../../../shared/formulario/campo/campo.component';
import { mensagemDoCampo } from '../../../../shared/formulario/formulario';
import { senhaDentroDoLimite } from '../../../../shared/formulario/senha';
import { DialogoComponent } from '../../../../shared/ui/dialogo/dialogo.component';
import { EnvioDaExclusao, PedidoDeExclusaoPorLink } from '../exclusao-exibida';

const MENSAGEM_DO_LINK: Partial<Record<PedidoDeExclusaoPorLink, string>> = {
  enviado: 'Link enviado. A conta só é apagada no clique, que vale por 30 minutos.',
  aguarde: 'Aguarde alguns minutos para pedir outro link.',
  falha: 'Não foi possível enviar agora. Tente de novo em instantes.',
};

@Component({
  selector: 'umbra-exclusao-da-conta',
  imports: [AvisoDeFormularioComponent, CampoComponent, DialogoComponent, FrasesEmLinhasPipe, ReactiveFormsModule],
  templateUrl: './exclusao-da-conta.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExclusaoDaContaComponent {
  readonly temSenha = input.required<boolean>();
  readonly envio = input<EnvioDaExclusao>({ tipo: 'parado' });
  readonly pedidoPorLink = input<PedidoDeExclusaoPorLink>('parado');
  readonly excluir = output<string>();
  readonly pedirLink = output<void>();

  protected readonly confirmando = signal(false);
  protected readonly excluindo = computed(() => this.envio().tipo === 'excluindo');
  protected readonly falha = computed(() => {
    const envio = this.envio();
    return envio.tipo === 'falhou' ? envio.mensagem : null;
  });
  protected readonly mensagemDoLink = computed(() => MENSAGEM_DO_LINK[this.pedidoPorLink()] ?? null);
  protected readonly linkFalhou = computed(() => ['aguarde', 'falha'].includes(this.pedidoPorLink()));
  protected readonly mensagem = mensagemDoCampo;

  protected readonly senha = inject(NonNullableFormBuilder).control('', [Validators.required, senhaDentroDoLimite]);

  constructor() {
    effect(() => {
      const envio = this.envio();
      untracked(() => {
        if (envio.tipo === 'senha-recusada') {
          this.senha.setErrors({ senhaAtualIncorreta: true });
          this.senha.markAsTouched();
        }
      });
    });
  }

  protected abrir(): void {
    this.senha.reset();
    this.confirmando.set(true);
  }

  protected fechar(): void {
    if (!this.excluindo()) {
      this.confirmando.set(false);
    }
  }

  protected confirmar(): void {
    if (this.excluindo()) {
      return;
    }
    if (this.senha.invalid) {
      this.senha.markAsTouched();
      return;
    }
    this.excluir.emit(this.senha.value);
  }
}

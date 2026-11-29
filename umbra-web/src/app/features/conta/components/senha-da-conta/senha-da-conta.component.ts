import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FrasesEmLinhasPipe } from '../../../../shared/formatacao/frases-em-linhas.pipe';
import { AvisoDeFormularioComponent } from '../../../../shared/formulario/aviso/aviso-de-formulario.component';
import { CampoComponent } from '../../../../shared/formulario/campo/campo.component';
import { focarPrimeiroInvalido, igualAoCampo, mensagemDoCampo } from '../../../../shared/formulario/formulario';
import { MINIMO_DA_SENHA, senhaDentroDoLimite, validadoresDaSenhaNova } from '../../../../shared/formulario/senha';
import { RecusaDeCampo } from '../dados-exibidos';
import { EnvioDaSenha, PedidoDeDefinicao, TrocaPedida } from '../senha-exibida';

const PREFIXO = 'senha';
const MENSAGEM_DA_DEFINICAO: Partial<Record<PedidoDeDefinicao, string>> = {
  enviado: 'Link enviado. Ele vale por 30 minutos.',
  aguarde: 'Aguarde alguns minutos para pedir outro link.',
  falha: 'Não foi possível enviar agora. Tente de novo em instantes.',
};
const CAMPO_DO_FORMULARIO: Readonly<Record<string, 'atual' | 'nova'>> = { senhaAtual: 'atual', novaSenha: 'nova' };

@Component({
  selector: 'umbra-senha-da-conta',
  imports: [AvisoDeFormularioComponent, CampoComponent, FrasesEmLinhasPipe, ReactiveFormsModule],
  templateUrl: './senha-da-conta.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SenhaDaContaComponent {
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly temSenha = input.required<boolean>();
  readonly envio = input<EnvioDaSenha>({ tipo: 'parado' });
  readonly pedidoDeDefinicao = input<PedidoDeDefinicao>('parado');
  readonly trocar = output<TrocaPedida>();
  readonly pedirDefinicao = output<void>();

  protected readonly editando = signal(false);
  protected readonly salvando = computed(() => this.envio().tipo === 'salvando');
  protected readonly falha = computed(() => {
    const envio = this.envio();
    return envio.tipo === 'falhou' ? envio.mensagem : null;
  });
  protected readonly mensagemDaDefinicao = computed(() => MENSAGEM_DA_DEFINICAO[this.pedidoDeDefinicao()] ?? null);
  protected readonly definicaoFalhou = computed(() => ['aguarde', 'falha'].includes(this.pedidoDeDefinicao()));
  protected readonly dicaDaSenha = `Mínimo de ${MINIMO_DA_SENHA} caracteres. As outras sessões serão encerradas.`;
  protected readonly mensagem = mensagemDoCampo;

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    atual: ['', [Validators.required, senhaDentroDoLimite]],
    nova: ['', [Validators.required, ...validadoresDaSenhaNova]],
    repetida: ['', [Validators.required, igualAoCampo('nova')]],
  });

  constructor() {
    this.formulario.controls.nova.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.formulario.controls.repetida.updateValueAndValidity({ emitEvent: false }));
    effect(() => {
      const envio = this.envio();
      untracked(() => {
        if (envio.tipo === 'recusado') {
          this.recusarCampos(envio.recusas);
        }
      });
    });
  }

  protected abrir(): void {
    this.formulario.reset();
    this.editando.set(true);
  }

  protected cancelar(): void {
    this.editando.set(false);
  }

  protected enviar(): void {
    if (this.salvando()) {
      return;
    }
    if (this.formulario.invalid) {
      focarPrimeiroInvalido(this.formulario, this.raiz.nativeElement, PREFIXO);
      return;
    }
    const { atual, nova } = this.formulario.getRawValue();
    this.trocar.emit({ senhaAtual: atual, novaSenha: nova });
  }

  private recusarCampos(recusas: readonly RecusaDeCampo[]): void {
    recusas.forEach(({ campo, mensagem }) => {
      const controle = this.formulario.controls[CAMPO_DO_FORMULARIO[campo] ?? 'nova'];
      controle.setErrors(campo === 'senhaAtual' ? { senhaAtualIncorreta: true } : { servidor: mensagem });
      controle.markAsTouched();
    });
    focarPrimeiroInvalido(this.formulario, this.raiz.nativeElement, PREFIXO);
  }
}

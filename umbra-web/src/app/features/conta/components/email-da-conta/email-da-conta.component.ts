import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FrasesEmLinhasPipe } from '../../../../shared/formatacao/frases-em-linhas.pipe';
import { AvisoDeFormularioComponent } from '../../../../shared/formulario/aviso/aviso-de-formulario.component';
import { CampoComponent } from '../../../../shared/formulario/campo/campo.component';
import { MAXIMO_DO_EMAIL, focarPrimeiroInvalido, mensagemDoCampo } from '../../../../shared/formulario/formulario';
import { senhaDentroDoLimite } from '../../../../shared/formulario/senha';
import { RecusaDeCampo } from '../dados-exibidos';
import { EmailExibido, EnvioDaTrocaDeEmail, SituacaoDoReenvio, TrocaDeEmailPedida } from '../email-exibido';

const PREFIXO = 'email';
const CAMPO_DO_FORMULARIO: Readonly<Record<string, 'novo' | 'senha'>> = { novoEmail: 'novo', senhaAtual: 'senha' };
const MENSAGEM_DO_REENVIO: Partial<Record<SituacaoDoReenvio, string>> = {
  enviado: 'Link enviado. Confira também a caixa de spam.',
  aguarde: 'Aguarde alguns minutos para pedir outro link.',
  falha: 'Não foi possível enviar agora. Tente de novo em instantes.',
};

@Component({
  selector: 'umbra-email-da-conta',
  imports: [AvisoDeFormularioComponent, CampoComponent, FrasesEmLinhasPipe, ReactiveFormsModule],
  templateUrl: './email-da-conta.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmailDaContaComponent {
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly conta = input.required<EmailExibido>();
  readonly reenvio = input<SituacaoDoReenvio>('parado');
  readonly envio = input<EnvioDaTrocaDeEmail>({ tipo: 'parado' });
  readonly reenviar = output<void>();
  readonly trocar = output<TrocaDeEmailPedida>();

  protected readonly editando = signal(false);
  protected readonly enviando = computed(() => this.envio().tipo === 'enviando');
  protected readonly pendente = computed(() => {
    const envio = this.envio();
    return envio.tipo === 'enviado' ? envio.novoEmail : null;
  });
  protected readonly falha = computed(() => {
    const envio = this.envio();
    return envio.tipo === 'falhou' ? envio.mensagem : null;
  });
  protected readonly mensagemDoReenvio = computed(() => MENSAGEM_DO_REENVIO[this.reenvio()] ?? null);
  protected readonly mensagem = mensagemDoCampo;

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    novo: ['', [Validators.required, Validators.email, Validators.maxLength(MAXIMO_DO_EMAIL)]],
    senha: ['', [Validators.required, senhaDentroDoLimite]],
  });

  constructor() {
    effect(() => {
      const envio = this.envio();
      untracked(() => this.reagir(envio));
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
    if (this.enviando()) {
      return;
    }
    if (this.formulario.invalid) {
      focarPrimeiroInvalido(this.formulario, this.raiz.nativeElement, PREFIXO);
      return;
    }
    const { novo, senha } = this.formulario.getRawValue();
    this.trocar.emit({ novoEmail: novo.trim(), senhaAtual: senha });
  }

  private reagir(envio: EnvioDaTrocaDeEmail): void {
    if (envio.tipo === 'enviado') {
      this.editando.set(false);
    } else if (envio.tipo === 'recusado') {
      this.recusarCampos(envio.recusas);
    }
  }

  private recusarCampos(recusas: readonly RecusaDeCampo[]): void {
    recusas.forEach(({ campo, mensagem }) => {
      const nome = CAMPO_DO_FORMULARIO[campo] ?? 'novo';
      const controle = this.formulario.controls[nome];
      controle.setErrors(campo === 'senhaAtual' ? { senhaAtualIncorreta: true } : { servidor: mensagem });
      controle.markAsTouched();
    });
    focarPrimeiroInvalido(this.formulario, this.raiz.nativeElement, PREFIXO);
  }
}

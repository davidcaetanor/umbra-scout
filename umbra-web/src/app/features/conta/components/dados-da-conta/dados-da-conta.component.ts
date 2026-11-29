import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FrasesEmLinhasPipe } from '../../../../shared/formatacao/frases-em-linhas.pipe';
import { cepComMascara, cepSemMascara } from '../../../../shared/formatacao/cep';
import { AvisoDeFormularioComponent } from '../../../../shared/formulario/aviso/aviso-de-formulario.component';
import { CampoComponent } from '../../../../shared/formulario/campo/campo.component';
import { MAXIMO_DO_NOME, focarPrimeiroInvalido, mensagemDoCampo } from '../../../../shared/formulario/formulario';
import { DadosEditados, DadosExibidos, EnvioDosDados, RecusaDeCampo } from '../dados-exibidos';

const PREFIXO = 'dados';
const FORMATO_DO_CEP = /^\d{8}$/;
const CAMPO_DO_FORMULARIO: Readonly<Record<string, 'nome' | 'cep'>> = { nomeExibicao: 'nome', cep: 'cep' };

@Component({
  selector: 'umbra-dados-da-conta',
  imports: [AvisoDeFormularioComponent, CampoComponent, FrasesEmLinhasPipe, ReactiveFormsModule],
  templateUrl: './dados-da-conta.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DadosDaContaComponent {
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly dados = input.required<DadosExibidos>();
  readonly envio = input<EnvioDosDados>({ tipo: 'parado' });
  readonly salvar = output<DadosEditados>();

  protected readonly editando = signal(false);
  protected readonly salvando = computed(() => this.envio().tipo === 'salvando');
  protected readonly salvo = signal(false);
  protected readonly falha = computed(() => {
    const envio = this.envio();
    return envio.tipo === 'falhou' ? envio.mensagem : null;
  });
  protected readonly cepSemRegiao = computed(() => this.dados().cep !== null && this.dados().regiao === null);
  protected readonly cepExibido = computed(() => {
    const cep = this.dados().cep;
    return cep === null ? null : cepComMascara(cep);
  });
  protected readonly mensagem = mensagemDoCampo;

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nome: ['', [Validators.required, Validators.maxLength(MAXIMO_DO_NOME)]],
    cep: ['', [cepValido]],
  });

  constructor() {
    effect(() => {
      const envio = this.envio();
      untracked(() => this.reagir(envio));
    });
  }

  protected editar(): void {
    const { nome, cep } = this.dados();
    this.formulario.reset({ nome, cep: cep === null ? '' : cepComMascara(cep) });
    this.salvo.set(false);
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
    const { nome, cep } = this.formulario.getRawValue();
    this.salvar.emit({ nome: nome.trim(), cep: cepSemMascara(cep) });
  }

  private reagir(envio: EnvioDosDados): void {
    if (envio.tipo === 'salvo') {
      this.editando.set(false);
      this.salvo.set(true);
    } else if (envio.tipo === 'recusado') {
      this.recusarCampos(envio.recusas);
    }
  }

  private recusarCampos(recusas: readonly RecusaDeCampo[]): void {
    recusas.forEach(({ campo, mensagem }) => {
      const controle = this.formulario.controls[CAMPO_DO_FORMULARIO[campo] ?? 'nome'];
      controle.setErrors({ servidor: mensagem });
      controle.markAsTouched();
    });
    focarPrimeiroInvalido(this.formulario, this.raiz.nativeElement, PREFIXO);
  }
}

function cepValido(controle: { value: string }): Record<string, unknown> | null {
  const cep = cepSemMascara(controle.value ?? '');
  return cep === null || FORMATO_DO_CEP.test(cep) ? null : { cep: true };
}

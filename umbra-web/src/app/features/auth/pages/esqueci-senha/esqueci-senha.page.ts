import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FrasesEmLinhasPipe } from '../../../../shared/formatacao/frases-em-linhas.pipe';
import { AvisoDeFormularioComponent } from '../../../../shared/formulario/aviso/aviso-de-formulario.component';
import { CampoComponent } from '../../../../shared/formulario/campo/campo.component';
import { MAXIMO_DO_EMAIL, focarPrimeiroInvalido, mensagemDoCampo } from '../../../../shared/formulario/formulario';
import { MolduraEntradaComponent } from '../../components/moldura-entrada/moldura-entrada.component';
import { ResultadoDoPedidoDeLink } from '../../data/auth.modelos';
import { RecuperacaoDeSenhaService } from '../../data/recuperacao-de-senha.service';

@Component({
  selector: 'umbra-esqueci-senha-page',
  imports: [AvisoDeFormularioComponent, CampoComponent, FrasesEmLinhasPipe, MolduraEntradaComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './esqueci-senha.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EsqueciSenhaPage {
  private readonly recuperacao = inject(RecuperacaoDeSenhaService);
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(MAXIMO_DO_EMAIL)]],
  });
  protected readonly enviando = signal(false);
  protected readonly resultado = signal<ResultadoDoPedidoDeLink | null>(null);
  protected readonly mensagem = mensagemDoCampo;

  protected async enviar(): Promise<void> {
    if (this.enviando()) {
      return;
    }
    if (this.formulario.invalid) {
      focarPrimeiroInvalido(this.formulario, this.raiz.nativeElement, 'esqueci');
      return;
    }
    this.enviando.set(true);
    this.resultado.set(await this.recuperacao.pedirLink(this.formulario.getRawValue().email.trim()));
    this.enviando.set(false);
  }
}

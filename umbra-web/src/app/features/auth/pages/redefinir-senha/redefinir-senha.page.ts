import { DOCUMENT, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FrasesEmLinhasPipe } from '../../../../shared/formatacao/frases-em-linhas.pipe';
import { AvisoDeFormularioComponent } from '../../../../shared/formulario/aviso/aviso-de-formulario.component';
import { CampoComponent } from '../../../../shared/formulario/campo/campo.component';
import { focarPrimeiroInvalido, igualAoCampo, mensagemDoCampo } from '../../../../shared/formulario/formulario';
import { MINIMO_DA_SENHA, validadoresDaSenhaNova } from '../../../../shared/formulario/senha';
import { tokenDoFragmento } from '../../../../shared/navegacao/token-do-fragmento';
import { MolduraEntradaComponent } from '../../components/moldura-entrada/moldura-entrada.component';
import { ResultadoDaRedefinicao } from '../../data/auth.modelos';
import { RecuperacaoDeSenhaService } from '../../data/recuperacao-de-senha.service';

export const ROTA_DA_REDEFINICAO = '/redefinir-senha';

type EstadoDaRedefinicao = 'pronto' | 'salvando' | ResultadoDaRedefinicao;

@Component({
  selector: 'umbra-redefinir-senha-page',
  imports: [AvisoDeFormularioComponent, CampoComponent, FrasesEmLinhasPipe, MolduraEntradaComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './redefinir-senha.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RedefinirSenhaPage implements OnInit {
  private readonly recuperacao = inject(RecuperacaoDeSenhaService);
  private readonly documento = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef);

  private token: string | null = null;

  protected readonly estado = signal<EstadoDaRedefinicao>('pronto');
  protected readonly semLink = signal(false);
  protected readonly dicaDaSenha = `Mínimo de ${MINIMO_DA_SENHA} caracteres.`;
  protected readonly mensagem = mensagemDoCampo;

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nova: ['', [Validators.required, ...validadoresDaSenhaNova]],
    repetida: ['', [Validators.required, igualAoCampo('nova')]],
  });

  constructor() {
    this.formulario.controls.nova.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.formulario.controls.repetida.updateValueAndValidity({ emitEvent: false }));
  }

  ngOnInit(): void {
    this.token = tokenDoFragmento(this.documento.defaultView?.location.hash ?? '');
    this.location.replaceState(ROTA_DA_REDEFINICAO);
    this.semLink.set(this.token === null);
  }

  protected async salvar(): Promise<void> {
    if (this.token === null || this.estado() === 'salvando') {
      return;
    }
    if (this.formulario.invalid) {
      focarPrimeiroInvalido(this.formulario, this.raiz.nativeElement, 'redefinir');
      return;
    }
    this.estado.set('salvando');
    const resultado = await this.recuperacao.redefinir(this.token, this.formulario.getRawValue().nova);
    this.estado.set(resultado);
    if (resultado === 'senha-recusada') {
      this.formulario.controls.nova.setErrors({ senhaCurta: { minimo: MINIMO_DA_SENHA } });
      focarPrimeiroInvalido(this.formulario, this.raiz.nativeElement, 'redefinir');
    }
  }
}

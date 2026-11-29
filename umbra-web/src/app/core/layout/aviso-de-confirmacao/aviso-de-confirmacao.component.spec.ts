import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SessaoService, UsuarioDaSessao } from '../../sessao';
import { AvisoDeConfirmacaoComponent } from './aviso-de-confirmacao.component';

@Component({ selector: 'umbra-pagina-teste', template: '' })
class PaginaTesteComponent {}

const USUARIO: UsuarioDaSessao = { nome: 'Ana', nomeCompleto: 'Ana Maria', email: 'ana@exemplo.com', emailConfirmado: false };

describe('AvisoDeConfirmacaoComponent', () => {
  const usuario = signal<UsuarioDaSessao | null>(null);
  let fixture: ComponentFixture<AvisoDeConfirmacaoComponent>;

  async function montar(rota = '/catalogo'): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [AvisoDeConfirmacaoComponent],
      providers: [
        provideRouter([{ path: '**', component: PaginaTesteComponent }]),
        { provide: SessaoService, useValue: { usuario } },
      ],
    });
    await TestBed.inject(Router).navigateByUrl(rota);
    fixture = TestBed.createComponent(AvisoDeConfirmacaoComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    sessionStorage.clear();
    usuario.set(USUARIO);
  });

  it('avisa quem tem email nao confirmado e leva a Minha conta', async () => {
    const tela = await montar();

    expect(tela.textContent).toContain('Confirme seu email para receber os avisos de preço.');
    expect(tela.querySelector('a')!.getAttribute('href')).toBe('/conta');
  });

  it.each([
    ['sem sessao', null],
    ['com email confirmado', { ...USUARIO, emailConfirmado: true }],
  ])('nao aparece %s', async (_caso, atual) => {
    usuario.set(atual);

    expect((await montar()).querySelector('section')).toBeNull();
  });

  it.each(['/conta', '/confirmar-email'])('nao aparece em %s', async (rota) => {
    expect((await montar(rota)).querySelector('section')).toBeNull();
  });

  it('dispensado some e continua dispensado na mesma aba', async () => {
    const tela = await montar();

    tela.querySelector<HTMLButtonElement>('button')!.click();
    await TestBed.inject(Router).navigateByUrl('/monitoramentos');
    await fixture.whenStable();

    expect(tela.querySelector('section')).toBeNull();
    expect(sessionStorage.getItem('umbra.aviso-de-confirmacao.dispensado')).toBe('1');
  });

  it('some assim que a sessao confirma o email', async () => {
    const tela = await montar();

    usuario.set({ ...USUARIO, emailConfirmado: true });
    await fixture.whenStable();

    expect(tela.querySelector('section')).toBeNull();
  });
});

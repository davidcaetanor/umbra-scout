import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OUTRA_SENHA_VALIDA } from '../../../../shared/formulario/senhas-de-teste';
import { RecuperacaoDeSenhaService } from '../../data/recuperacao-de-senha.service';
import { RedefinirSenhaPage } from './redefinir-senha.page';

const TOKEN = 'Tq3vVv0f2mJqk9cX8b7Zq1W4e5R6t7Y8u9I0o1P2a3S';

describe('RedefinirSenhaPage', () => {
  let fixture: ComponentFixture<RedefinirSenhaPage>;
  let redefinir: ReturnType<typeof vi.fn>;
  let substituir: ReturnType<typeof vi.spyOn>;

  async function abrir(fragmento: string): Promise<HTMLElement> {
    window.history.replaceState(null, '', `/redefinir-senha${fragmento}`);
    TestBed.configureTestingModule({
      imports: [RedefinirSenhaPage],
      providers: [provideRouter([]), { provide: RecuperacaoDeSenhaService, useValue: { redefinir } }],
    });
    substituir = vi.spyOn(TestBed.inject(Location), 'replaceState');
    fixture = TestBed.createComponent(RedefinirSenhaPage);
    await estabilizar();
    return fixture.nativeElement as HTMLElement;
  }

  async function estabilizar(): Promise<void> {
    await new Promise((pronto) => setTimeout(pronto));
    await fixture.whenStable();
  }

  function preencher(tela: HTMLElement, id: string, valor: string): void {
    const campo = tela.querySelector<HTMLInputElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    campo.dispatchEvent(new Event('blur'));
  }

  async function salvar(tela: HTMLElement): Promise<void> {
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await estabilizar();
  }

  const titulo = (tela: HTMLElement): string => tela.querySelector('h1')!.textContent!.trim();

  beforeEach(() => {
    redefinir = vi.fn();
  });

  it('tira o token da barra e mostra o formulario', async () => {
    const tela = await abrir(`#token=${TOKEN}`);

    expect(substituir).toHaveBeenCalledWith('/redefinir-senha');
    expect(titulo(tela)).toBe('Nova senha');
  });

  it('sem token oferece pedir outro link', async () => {
    const tela = await abrir('');

    expect(titulo(tela)).toBe('Link sem validade');
    expect(tela.querySelector('a')?.getAttribute('href')).toBe('/esqueci-senha');
  });

  it('nao envia senha curta nem repeticao diferente', async () => {
    const tela = await abrir(`#token=${TOKEN}`);

    preencher(tela, 'redefinir-nova', 'a'.repeat(14));
    preencher(tela, 'redefinir-repetida', 'b'.repeat(14));
    await salvar(tela);

    expect(redefinir).not.toHaveBeenCalled();
    expect(tela.textContent).toContain('Use pelo menos 15 caracteres.');
    expect(tela.textContent).toContain('As senhas não são iguais.');
  });

  it('grava a senha nova e leva ao login', async () => {
    redefinir.mockResolvedValue('redefinida');
    const tela = await abrir(`#token=${TOKEN}`);

    preencher(tela, 'redefinir-nova', OUTRA_SENHA_VALIDA);
    preencher(tela, 'redefinir-repetida', OUTRA_SENHA_VALIDA);
    await salvar(tela);

    expect(redefinir).toHaveBeenCalledWith(TOKEN, OUTRA_SENHA_VALIDA);
    expect(titulo(tela)).toBe('Senha alterada');
    expect(tela.querySelector('a')?.getAttribute('href')).toBe('/entrar');
  });

  it('link recusado pela API oferece pedir outro', async () => {
    redefinir.mockResolvedValue('recusado');
    const tela = await abrir(`#token=${TOKEN}`);

    preencher(tela, 'redefinir-nova', OUTRA_SENHA_VALIDA);
    preencher(tela, 'redefinir-repetida', OUTRA_SENHA_VALIDA);
    await salvar(tela);

    expect(titulo(tela)).toBe('Link sem validade');
  });

  it.each([
    ['senha-recusada', 'Use pelo menos 15 caracteres.'],
    ['aguarde', 'Muitas tentativas seguidas.'],
    ['falha', 'Não foi possível salvar agora.'],
  ])('mantem o formulario quando o resultado e %s', async (resultado, mensagem) => {
    redefinir.mockResolvedValue(resultado);
    const tela = await abrir(`#token=${TOKEN}`);

    preencher(tela, 'redefinir-nova', OUTRA_SENHA_VALIDA);
    preencher(tela, 'redefinir-repetida', OUTRA_SENHA_VALIDA);
    await salvar(tela);

    expect(titulo(tela)).toBe('Nova senha');
    expect(tela.textContent).toContain(mensagem);
  });
});

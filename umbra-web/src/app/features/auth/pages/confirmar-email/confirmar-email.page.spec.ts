import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SessaoService } from '../../../../core/sessao';
import { AuthService } from '../../data/auth.service';
import { ConfirmarEmailPage } from './confirmar-email.page';

const TOKEN = 'Tq3vVv0f2mJqk9cX8b7Zq1W4e5R6t7Y8u9I0o1P2a3S';

describe('ConfirmarEmailPage', () => {
  let fixture: ComponentFixture<ConfirmarEmailPage>;
  let auth: { confirmarEmail: ReturnType<typeof vi.fn> };
  let substituir: ReturnType<typeof vi.spyOn>;
  const autenticado = signal(false);

  async function abrir(fragmento: string): Promise<HTMLElement> {
    window.history.replaceState(null, '', `/confirmar-email${fragmento}`);
    TestBed.configureTestingModule({
      imports: [ConfirmarEmailPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: SessaoService, useValue: { autenticado } },
      ],
    });
    substituir = vi.spyOn(TestBed.inject(Location), 'replaceState');
    fixture = TestBed.createComponent(ConfirmarEmailPage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const botao = (tela: HTMLElement): HTMLButtonElement => tela.querySelector<HTMLButtonElement>('button')!;
  const titulo = (tela: HTMLElement): string => tela.querySelector('h1')!.textContent!.trim();

  beforeEach(() => {
    auth = { confirmarEmail: vi.fn() };
    autenticado.set(false);
  });

  afterEach(() => window.history.replaceState(null, '', '/'));

  it('tira o token da barra e so confirma depois do clique', async () => {
    auth.confirmarEmail.mockResolvedValue('confirmado');
    const tela = await abrir(`#token=${TOKEN}`);

    expect(substituir).toHaveBeenCalledWith('/confirmar-email');
    expect(auth.confirmarEmail).not.toHaveBeenCalled();

    botao(tela).click();
    await fixture.whenStable();

    expect(auth.confirmarEmail).toHaveBeenCalledExactlyOnceWith(TOKEN);
    expect(titulo(tela)).toBe('Email confirmado');
    expect(tela.querySelector('a')!.getAttribute('href')).toBe('/monitoramentos');
  });

  it('ignora o segundo clique enquanto confirma', async () => {
    auth.confirmarEmail.mockReturnValue(new Promise(() => undefined));
    const tela = await abrir(`#token=${TOKEN}`);

    botao(tela).click();
    botao(tela).click();
    await fixture.whenStable();

    expect(auth.confirmarEmail).toHaveBeenCalledTimes(1);
    expect(botao(tela).getAttribute('aria-busy')).toBe('true');
  });

  it('link recusado leva a Minha conta para quem esta logado', async () => {
    auth.confirmarEmail.mockResolvedValue('recusado');
    autenticado.set(true);
    const tela = await abrir(`#token=${TOKEN}`);

    botao(tela).click();
    await fixture.whenStable();

    expect(titulo(tela)).toBe('Link sem validade');
    expect(tela.querySelector('a')!.getAttribute('href')).toBe('/conta');
  });

  it('sem token no link mostra a recusa e leva a entrar quem nao esta logado', async () => {
    const tela = await abrir('');

    expect(titulo(tela)).toBe('Link sem validade');
    expect(tela.querySelector('a')!.getAttribute('href')).toBe('/entrar?returnUrl=%2Fconta');
    expect(auth.confirmarEmail).not.toHaveBeenCalled();
  });

  it('limite de tentativas pede para aguardar e mantem o botao', async () => {
    auth.confirmarEmail.mockResolvedValue('aguarde');
    const tela = await abrir(`#token=${TOKEN}`);

    botao(tela).click();
    await fixture.whenStable();

    expect(tela.textContent).toContain('Aguarde alguns minutos');
    expect(botao(tela).textContent).toContain('Confirmar email');
  });

  it('falha inesperada pede para tentar de novo', async () => {
    auth.confirmarEmail.mockResolvedValue('falha');
    const tela = await abrir(`#token=${TOKEN}`);

    botao(tela).click();
    await fixture.whenStable();

    expect(tela.textContent).toContain('Não foi possível confirmar agora.');
  });
});

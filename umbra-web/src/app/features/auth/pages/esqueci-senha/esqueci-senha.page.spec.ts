import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RecuperacaoDeSenhaService } from '../../data/recuperacao-de-senha.service';
import { EsqueciSenhaPage } from './esqueci-senha.page';

describe('EsqueciSenhaPage', () => {
  let fixture: ComponentFixture<EsqueciSenhaPage>;
  let pedirLink: ReturnType<typeof vi.fn>;

  async function abrir(): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [EsqueciSenhaPage],
      providers: [provideRouter([]), { provide: RecuperacaoDeSenhaService, useValue: { pedirLink } }],
    });
    fixture = TestBed.createComponent(EsqueciSenhaPage);
    await estabilizar();
    return fixture.nativeElement as HTMLElement;
  }

  async function estabilizar(): Promise<void> {
    await new Promise((pronto) => setTimeout(pronto));
    await fixture.whenStable();
  }

  async function pedir(tela: HTMLElement, email: string): Promise<void> {
    const campo = tela.querySelector<HTMLInputElement>('#esqueci-email')!;
    campo.value = email;
    campo.dispatchEvent(new Event('input'));
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await estabilizar();
  }

  beforeEach(() => {
    pedirLink = vi.fn();
  });

  it('nao pede com email invalido', async () => {
    const tela = await abrir();

    await pedir(tela, 'sem-arroba');

    expect(pedirLink).not.toHaveBeenCalled();
    expect(tela.textContent).toContain('Informe um email válido');
  });

  it.each([
    ['enviado', 'Se houver conta com este email, o link chega em alguns minutos.'],
    ['aguarde', 'Muitas tentativas seguidas.'],
    ['falha', 'Não foi possível enviar agora.'],
  ])('mostra o resultado %s', async (resultado, mensagem) => {
    pedirLink.mockResolvedValue(resultado);
    const tela = await abrir();

    await pedir(tela, ' ana@exemplo.com ');

    expect(pedirLink).toHaveBeenCalledWith('ana@exemplo.com');
    expect(tela.textContent).toContain(mensagem);
  });
});

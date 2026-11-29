import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SENHA_VALIDA } from '../../../../shared/formulario/senhas-de-teste';
import { EmailExibido, EnvioDaTrocaDeEmail, TrocaDeEmailPedida } from '../email-exibido';
import { EmailDaContaComponent } from './email-da-conta.component';

const CONTA: EmailExibido = { email: 'ana@exemplo.com', emailConfirmado: true, temSenha: true };

@Component({
  imports: [EmailDaContaComponent],
  template: '<umbra-email-da-conta [conta]="conta()" [envio]="envio()" (trocar)="pedidos.push($event)" />',
})
class HospedeiroComponent {
  readonly conta = signal(CONTA);
  readonly envio = signal<EnvioDaTrocaDeEmail>({ tipo: 'parado' });
  readonly pedidos: TrocaDeEmailPedida[] = [];
}

describe('EmailDaContaComponent', () => {
  let fixture: ComponentFixture<HospedeiroComponent>;

  async function estabilizar(): Promise<void> {
    await new Promise((pronto) => setTimeout(pronto));
    await fixture.whenStable();
  }

  async function abrir(conta: EmailExibido = CONTA): Promise<HTMLElement> {
    TestBed.configureTestingModule({ imports: [HospedeiroComponent] });
    fixture = TestBed.createComponent(HospedeiroComponent);
    fixture.componentInstance.conta.set(conta);
    await estabilizar();
    return fixture.nativeElement as HTMLElement;
  }

  const botao = (tela: HTMLElement, texto: string): HTMLButtonElement | undefined =>
    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto);

  function preencher(tela: HTMLElement, id: string, valor: string): void {
    const campo = tela.querySelector<HTMLInputElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    campo.dispatchEvent(new Event('blur'));
  }

  async function responder(envio: EnvioDaTrocaDeEmail): Promise<void> {
    fixture.componentInstance.envio.set(envio);
    await estabilizar();
  }

  async function pedirTroca(tela: HTMLElement, novo: string): Promise<void> {
    botao(tela, 'Trocar')!.click();
    await estabilizar();
    preencher(tela, 'email-novo', novo);
    preencher(tela, 'email-senha', SENHA_VALIDA);
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await estabilizar();
  }

  it('conta sem senha não oferece trocar o email', async () => {
    const tela = await abrir({ ...CONTA, temSenha: false });

    expect(botao(tela, 'Trocar')).toBeUndefined();
  });

  it('não pede com email inválido', async () => {
    const tela = await abrir();

    await pedirTroca(tela, 'sem-arroba');

    expect(fixture.componentInstance.pedidos).toEqual([]);
  });

  it('pede a troca e mostra o pedido pendente', async () => {
    const tela = await abrir();

    await pedirTroca(tela, ' novo@exemplo.com ');
    expect(fixture.componentInstance.pedidos).toEqual([{ novoEmail: 'novo@exemplo.com', senhaAtual: SENHA_VALIDA }]);

    await responder({ tipo: 'enviando' });
    expect(botao(tela, 'Enviando…')?.getAttribute('aria-busy')).toBe('true');

    await responder({ tipo: 'enviado', novoEmail: 'novo@exemplo.com' });
    expect(tela.querySelector('form')).toBeNull();
    expect(tela.textContent).toContain('Enviamos um link para novo@exemplo.com.');
  });

  it.each([
    [{ campo: 'senhaAtual', mensagem: 'não confere' }, 'Senha atual incorreta.'],
    [{ campo: 'novoEmail', mensagem: 'já é usado por outra conta' }, 'Este campo já é usado por outra conta.'],
  ])('marca o campo recusado %j', async (recusa, mensagem) => {
    const tela = await abrir();
    await pedirTroca(tela, 'novo@exemplo.com');

    await responder({ tipo: 'recusado', recusas: [recusa] });

    expect(tela.textContent).toContain(mensagem);
  });

  it('mostra a falha e fecha ao cancelar', async () => {
    const tela = await abrir();
    await pedirTroca(tela, 'novo@exemplo.com');

    await responder({ tipo: 'falhou', mensagem: 'Não foi possível enviar agora.' });
    expect(tela.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível enviar agora.');

    botao(tela, 'Cancelar')!.click();
    await estabilizar();
    expect(tela.querySelector('form')).toBeNull();
  });
});

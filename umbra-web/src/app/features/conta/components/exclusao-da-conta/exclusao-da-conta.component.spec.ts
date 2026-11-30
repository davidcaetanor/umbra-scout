import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SENHA_VALIDA } from '../../../../shared/formulario/senhas-de-teste';
import { EnvioDaExclusao, PedidoDeExclusaoPorLink } from '../exclusao-exibida';
import { ExclusaoDaContaComponent } from './exclusao-da-conta.component';

@Component({
  imports: [ExclusaoDaContaComponent],
  template: `<umbra-exclusao-da-conta
    [temSenha]="temSenha()"
    [envio]="envio()"
    [pedidoPorLink]="pedidoPorLink()"
    (excluir)="senhas.push($event)"
    (pedirLink)="links = links + 1"
  />`,
})
class HospedeiroComponent {
  readonly temSenha = signal(true);
  readonly envio = signal<EnvioDaExclusao>({ tipo: 'parado' });
  readonly pedidoPorLink = signal<PedidoDeExclusaoPorLink>('parado');
  readonly senhas: string[] = [];
  links = 0;
}

describe('ExclusaoDaContaComponent', () => {
  let fixture: ComponentFixture<HospedeiroComponent>;

  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });

  async function estabilizar(): Promise<void> {
    await new Promise((pronto) => setTimeout(pronto));
    await fixture.whenStable();
  }

  async function abrir(temSenha = true): Promise<HTMLElement> {
    TestBed.configureTestingModule({ imports: [HospedeiroComponent] });
    fixture = TestBed.createComponent(HospedeiroComponent);
    fixture.componentInstance.temSenha.set(temSenha);
    await estabilizar();
    return fixture.nativeElement as HTMLElement;
  }

  const botao = (tela: HTMLElement, texto: string): HTMLButtonElement | undefined =>
    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto);

  async function confirmarCom(tela: HTMLElement, senha: string): Promise<void> {
    botao(tela, 'Excluir conta')!.click();
    await estabilizar();
    const campo = tela.querySelector<HTMLInputElement>('#exclusao-senha')!;
    campo.value = senha;
    campo.dispatchEvent(new Event('input'));
    tela.querySelector('dialog form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await estabilizar();
  }

  it('não pede a exclusão sem a senha', async () => {
    const tela = await abrir();

    await confirmarCom(tela, '');

    expect(fixture.componentInstance.senhas).toEqual([]);
    expect(tela.textContent).toContain('Preencha este campo.');
  });

  it('pede a exclusão com a senha e mostra o andamento', async () => {
    const tela = await abrir();

    await confirmarCom(tela, SENHA_VALIDA);
    fixture.componentInstance.envio.set({ tipo: 'excluindo' });
    await estabilizar();

    expect(fixture.componentInstance.senhas).toEqual([SENHA_VALIDA]);
    expect(botao(tela, 'Excluindo…')?.getAttribute('aria-busy')).toBe('true');
  });

  it('marca a senha recusada e mostra a falha', async () => {
    const tela = await abrir();
    await confirmarCom(tela, SENHA_VALIDA);

    fixture.componentInstance.envio.set({ tipo: 'senha-recusada' });
    await estabilizar();
    expect(tela.textContent).toContain('Senha atual incorreta.');

    fixture.componentInstance.envio.set({ tipo: 'falhou', mensagem: 'Não foi possível excluir agora.' });
    await estabilizar();
    expect(tela.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível excluir agora.');
  });

  it('cancelar fecha o diálogo', async () => {
    const tela = await abrir();
    botao(tela, 'Excluir conta')!.click();
    await estabilizar();

    botao(tela, 'Cancelar')!.click();
    await estabilizar();

    expect(tela.querySelector('dialog')?.open).toBe(false);
  });

  it('conta só externa pede o link e mostra o resultado', async () => {
    const tela = await abrir(false);

    botao(tela, 'Enviar link de exclusão')!.click();
    expect(fixture.componentInstance.links).toBe(1);

    fixture.componentInstance.pedidoPorLink.set('enviado');
    await estabilizar();
    expect(tela.querySelector('[role="status"]')?.textContent).toContain('A conta só é apagada no clique');
  });
});

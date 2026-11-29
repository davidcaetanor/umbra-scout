import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OUTRA_SENHA_VALIDA, SENHA_VALIDA } from '../../../../shared/formulario/senhas-de-teste';
import { EnvioDaSenha, PedidoDeDefinicao, TrocaPedida } from '../senha-exibida';
import { SenhaDaContaComponent } from './senha-da-conta.component';

@Component({
  imports: [SenhaDaContaComponent],
  template: `<umbra-senha-da-conta
    [temSenha]="temSenha()"
    [envio]="envio()"
    [pedidoDeDefinicao]="definicao()"
    (trocar)="pedidos.push($event)"
    (pedirDefinicao)="definicoesPedidas = definicoesPedidas + 1"
  />`,
})
class HospedeiroComponent {
  readonly temSenha = signal(true);
  readonly definicao = signal<PedidoDeDefinicao>('parado');
  definicoesPedidas = 0;
  readonly envio = signal<EnvioDaSenha>({ tipo: 'parado' });
  readonly pedidos: TrocaPedida[] = [];
}

describe('SenhaDaContaComponent', () => {
  let fixture: ComponentFixture<HospedeiroComponent>;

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

  function botao(tela: HTMLElement, texto: string): HTMLButtonElement | undefined {
    return [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto);
  }

  function preencher(tela: HTMLElement, id: string, valor: string): void {
    const campo = tela.querySelector<HTMLInputElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    campo.dispatchEvent(new Event('blur'));
  }

  async function abrirFormulario(tela: HTMLElement): Promise<void> {
    botao(tela, 'Trocar')!.click();
    await estabilizar();
  }

  async function enviar(tela: HTMLElement): Promise<void> {
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await estabilizar();
  }

  async function responder(envio: EnvioDaSenha): Promise<void> {
    fixture.componentInstance.envio.set(envio);
    await estabilizar();
  }

  it('conta sem senha não oferece trocar', async () => {
    const tela = await abrir(false);

    expect(botao(tela, 'Trocar')).toBeUndefined();
    expect(tela.textContent).toContain('Sua conta entra pelo Discord ou pelo Google.');
  });

  it('conta sem senha pede o link e mostra o resultado', async () => {
    const tela = await abrir(false);

    botao(tela, 'Enviar link')!.click();
    expect(fixture.componentInstance.definicoesPedidas).toBe(1);

    fixture.componentInstance.definicao.set('enviando');
    await estabilizar();
    expect(botao(tela, 'Enviando…')?.disabled).toBe(true);

    fixture.componentInstance.definicao.set('aguarde');
    await estabilizar();
    expect(tela.querySelector('[role="status"]')?.textContent).toContain('Aguarde alguns minutos');
  });

  it('exige o mínimo e a repetição igual antes de pedir a troca', async () => {
    const tela = await abrir();
    await abrirFormulario(tela);

    preencher(tela, 'senha-atual', SENHA_VALIDA);
    preencher(tela, 'senha-nova', 'a'.repeat(14));
    preencher(tela, 'senha-repetida', 'b'.repeat(14));
    await enviar(tela);

    expect(fixture.componentInstance.pedidos).toEqual([]);
    expect(tela.textContent).toContain('Use pelo menos 15 caracteres.');
    expect(tela.textContent).toContain('As senhas não são iguais.');
  });

  it('pede a troca e mostra o andamento', async () => {
    const tela = await abrir();
    await abrirFormulario(tela);

    preencher(tela, 'senha-atual', SENHA_VALIDA);
    preencher(tela, 'senha-nova', OUTRA_SENHA_VALIDA);
    preencher(tela, 'senha-repetida', OUTRA_SENHA_VALIDA);
    await enviar(tela);
    await responder({ tipo: 'salvando' });

    expect(fixture.componentInstance.pedidos).toEqual([{ senhaAtual: SENHA_VALIDA, novaSenha: OUTRA_SENHA_VALIDA }]);
    expect(botao(tela, 'Trocando…')?.getAttribute('aria-busy')).toBe('true');
  });

  it('marca a senha atual recusada pela API', async () => {
    const tela = await abrir();
    await abrirFormulario(tela);

    await responder({ tipo: 'recusado', recusas: [{ campo: 'senhaAtual', mensagem: 'não confere' }] });

    expect(tela.textContent).toContain('Senha atual incorreta.');
  });

  it('mostra a falha e fecha ao cancelar', async () => {
    const tela = await abrir();
    await abrirFormulario(tela);

    await responder({ tipo: 'falhou', mensagem: 'Não foi possível trocar agora.' });
    expect(tela.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível trocar agora.');

    botao(tela, 'Cancelar')!.click();
    await estabilizar();
    expect(tela.querySelector('form')).toBeNull();
  });
});

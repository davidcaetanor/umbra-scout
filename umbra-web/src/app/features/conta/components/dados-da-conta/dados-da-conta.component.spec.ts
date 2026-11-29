import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DadosEditados, DadosExibidos, EnvioDosDados } from '../dados-exibidos';
import { DadosDaContaComponent } from './dados-da-conta.component';

const DADOS: DadosExibidos = {
  nome: 'Ana Maria',
  cep: null,
  regiao: null,
  membroDesde: '19 de novembro de 2026',
};

@Component({
  imports: [DadosDaContaComponent],
  template: '<umbra-dados-da-conta [dados]="dados()" [envio]="envio()" (salvar)="pedidos.push($event)" />',
})
class HospedeiroComponent {
  readonly dados = signal(DADOS);
  readonly envio = signal<EnvioDosDados>({ tipo: 'parado' });
  readonly pedidos: DadosEditados[] = [];
}

describe('DadosDaContaComponent', () => {
  let fixture: ComponentFixture<HospedeiroComponent>;

  async function abrir(dados: DadosExibidos = DADOS): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [HospedeiroComponent],
    });
    fixture = TestBed.createComponent(HospedeiroComponent);
    fixture.componentInstance.dados.set(dados);
    await estabilizar();
    return fixture.nativeElement as HTMLElement;
  }

  async function estabilizar(): Promise<void> {
    await new Promise((pronto) => setTimeout(pronto));
    await fixture.whenStable();
  }

  function botao(tela: HTMLElement, texto: string): HTMLButtonElement {
    const achado = [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto);
    if (!achado) {
      throw new Error(`botão ${texto} ausente`);
    }
    return achado;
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

  const pedidos = (): DadosEditados[] => fixture.componentInstance.pedidos;

  async function responder(envio: EnvioDosDados): Promise<void> {
    fixture.componentInstance.envio.set(envio);
    await estabilizar();
  }

  it('mostra os dados e a região não informada', async () => {
    const tela = await abrir();

    expect(tela.textContent).toContain('Ana Maria');
    expect(tela.textContent).toContain('Não informada');
  });

  it('mostra o CEP e avisa quando a cidade não foi achada', async () => {
    const tela = await abrir({ ...DADOS, cep: '01310100' });

    expect(tela.textContent).toContain('CEP 01310-100');
    expect(tela.querySelector('umbra-aviso-de-formulario')?.textContent).toContain('Não achamos a cidade deste CEP.');
  });

  it('abre o formulário com os valores atuais e volta ao cancelar', async () => {
    const tela = await abrir({ ...DADOS, cep: '01310100', regiao: 'São Paulo/SP' });

    botao(tela, 'Editar').click();
    await estabilizar();
    expect(tela.querySelector<HTMLInputElement>('#dados-nome')!.value).toBe('Ana Maria');
    expect(tela.querySelector<HTMLInputElement>('#dados-cep')!.value).toBe('01310-100');

    botao(tela, 'Cancelar').click();
    await estabilizar();
    expect(tela.querySelector('form')).toBeNull();
  });

  it('recusa CEP mal formado sem pedir para salvar', async () => {
    const tela = await abrir();
    botao(tela, 'Editar').click();
    await estabilizar();

    preencher(tela, 'dados-cep', '0131');
    await salvar(tela);

    expect(pedidos()).toEqual([]);
    expect(tela.textContent).toContain('O CEP tem 8 dígitos.');
  });

  it('pede para salvar sem máscara, mostra o andamento e confirma', async () => {
    const tela = await abrir();
    botao(tela, 'Editar').click();
    await estabilizar();

    preencher(tela, 'dados-nome', '  Ana  ');
    preencher(tela, 'dados-cep', '01310-100');
    await salvar(tela);
    expect(pedidos()).toEqual([{ nome: 'Ana', cep: '01310100' }]);

    await responder({ tipo: 'salvando' });
    expect(botao(tela, 'Salvando…').getAttribute('aria-busy')).toBe('true');

    fixture.componentInstance.dados.set({ ...DADOS, nome: 'Ana', cep: '01310100', regiao: 'São Paulo/SP' });
    await responder({ tipo: 'salvo' });
    expect(tela.querySelector('form')).toBeNull();
    expect(tela.textContent).toContain('São Paulo/SP');
    expect(tela.querySelector('[role="status"]')?.textContent).toContain('Dados salvos.');
  });

  it('pede CEP ausente quando o campo fica vazio', async () => {
    const tela = await abrir({ ...DADOS, cep: '01310100' });
    botao(tela, 'Editar').click();
    await estabilizar();

    preencher(tela, 'dados-cep', '');
    await salvar(tela);

    expect(pedidos()).toEqual([{ nome: 'Ana Maria', cep: null }]);
  });

  it('marca o campo recusado pela API', async () => {
    const tela = await abrir();
    botao(tela, 'Editar').click();
    await estabilizar();

    await responder({ tipo: 'recusado', recusas: [{ campo: 'nomeExibicao', mensagem: 'deve ter no máximo 60 caracteres' }] });

    expect(tela.textContent).toContain('Este campo deve ter no máximo 60 caracteres.');
    expect(tela.querySelector('form')).not.toBeNull();
  });

  it('mostra a falha e mantém o formulário', async () => {
    const tela = await abrir();
    botao(tela, 'Editar').click();
    await estabilizar();

    await responder({ tipo: 'falhou', mensagem: 'Não foi possível salvar agora.' });

    expect(tela.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível salvar agora.');
    expect(tela.querySelector('form')).not.toBeNull();
  });
});

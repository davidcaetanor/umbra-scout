import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ErroDaApi } from '../../../../core/erro';
import { AvisoService } from '../../../../shared/ui/aviso/aviso.service';
import { ContaService } from '../../data/conta.service';
import { MinhaContaPage } from './minha-conta.page';

const DADOS = {
  nome: 'Ana Maria da Silva',
  email: 'ana@exemplo.com',
  emailConfirmado: true,
  temSenha: true,
  cep: null,
  regiao: null,
  membroDesde: '19 de novembro de 2026',
};

describe('MinhaContaPage', () => {
  let fixture: ComponentFixture<MinhaContaPage>;
  let carregar: ReturnType<typeof vi.fn>;
  let reenviarConfirmacao: ReturnType<typeof vi.fn>;
  let atualizarDados: ReturnType<typeof vi.fn> = vi.fn();
  let trocarSenha: ReturnType<typeof vi.fn> = vi.fn();
  let pedirDefinicaoDeSenha: ReturnType<typeof vi.fn> = vi.fn();
  let excluirConta: ReturnType<typeof vi.fn> = vi.fn();

  async function estabilizar(): Promise<void> {
    await new Promise((pronto) => setTimeout(pronto));
    await fixture.whenStable();
  }

  async function abrir(): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [MinhaContaPage],
      providers: [provideRouter([]), { provide: ContaService, useValue: { carregar, reenviarConfirmacao, atualizarDados, trocarSenha, pedirDefinicaoDeSenha, excluirConta } }],
    });
    fixture = TestBed.createComponent(MinhaContaPage);
    await estabilizar();
    return fixture.nativeElement as HTMLElement;
  }

  const secaoDoEmail = (tela: HTMLElement): HTMLElement => tela.querySelector<HTMLElement>('[aria-labelledby="email-titulo"]')!;

  const termos = (tela: HTMLElement): Record<string, string | undefined> =>
    Object.fromEntries(
      [...tela.querySelectorAll('dt')].map((dt) => [dt.textContent?.trim() ?? '', dt.nextElementSibling?.textContent?.trim()]),
    );

  it('mostra que esta carregando', async () => {
    carregar = vi.fn().mockReturnValue(new Promise(() => undefined));

    const tela = await abrir();

    expect(tela.querySelector('[role="status"]')?.textContent).toContain('Carregando seus dados');
  });

  it('mostra o nome completo e diz quando a regiao nao foi informada', async () => {
    carregar = vi.fn().mockResolvedValue(DADOS);

    const tela = await abrir();

    expect(termos(tela)).toEqual({
      Nome: 'Ana Maria da Silva',
      Região: 'Não informada',
      'No Umbra desde': '19 de novembro de 2026',
    });
  });

  it('mostra a regiao quando existe', async () => {
    carregar = vi.fn().mockResolvedValue({ ...DADOS, regiao: 'São Paulo/SP' });

    expect(termos(await abrir())['Região']).toBe('São Paulo/SP');
  });

  it('na falha oferece tentar de novo e recarrega', async () => {
    carregar = vi.fn().mockRejectedValueOnce(new ErroDaApi({ tipo: 'rede' })).mockResolvedValueOnce(DADOS);
    const tela = await abrir();

    expect(tela.querySelector('[role="alert"]')?.textContent).toContain('Não conseguimos falar com o Umbra agora.');

    tela.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    await estabilizar();

    expect(carregar).toHaveBeenCalledTimes(2);
    expect(termos(tela)['Nome']).toBe('Ana Maria da Silva');
  });

  it('na sessao encerrada continua carregando ate o login assumir', async () => {
    carregar = vi.fn().mockRejectedValue(new ErroDaApi({ tipo: 'sessao-encerrada' }));

    const tela = await abrir();

    expect(tela.querySelector('[role="alert"]')).toBeNull();
    expect(tela.querySelector('[role="status"]')?.textContent).toContain('Carregando seus dados');
  });

  describe('email nao confirmado', () => {
    const botaoDeReenvio = (tela: HTMLElement): HTMLButtonElement | null =>
      [...secaoDoEmail(tela).querySelectorAll<HTMLButtonElement>('button')].find((botao) => botao.textContent?.includes('link')) ??
      null;

    beforeEach(() => {
      carregar = vi.fn().mockResolvedValue({ ...DADOS, emailConfirmado: false });
      reenviarConfirmacao = vi.fn();
    });

    it('marca o email e oferece reenviar o link', async () => {
      const tela = await abrir();

      expect(secaoDoEmail(tela).textContent).toContain('não confirmado');
      expect(botaoDeReenvio(tela)).not.toBeNull();
    });

    it('avisa que o link foi enviado', async () => {
      reenviarConfirmacao.mockResolvedValue('enviado');
      const tela = await abrir();

      botaoDeReenvio(tela)!.click();
      await estabilizar();

      expect(reenviarConfirmacao).toHaveBeenCalledTimes(1);
      expect(secaoDoEmail(tela).querySelector('[role="status"]')?.textContent).toBe('Link enviado.\nConfira também a caixa de spam.');
    });

    it('pede para aguardar acima do limite', async () => {
      reenviarConfirmacao.mockResolvedValue('aguarde');
      const tela = await abrir();

      botaoDeReenvio(tela)!.click();
      await estabilizar();

      expect(secaoDoEmail(tela).querySelector('[role="status"]')?.textContent).toContain('Aguarde alguns minutos');
    });

    it('ignora o segundo clique enquanto envia', async () => {
      reenviarConfirmacao.mockReturnValue(new Promise(() => undefined));
      const tela = await abrir();

      botaoDeReenvio(tela)!.click();
      botaoDeReenvio(tela)!.click();
      await estabilizar();

      expect(reenviarConfirmacao).toHaveBeenCalledTimes(1);
    });

    it('esconde o reenvio quando a API diz que ja confirmou', async () => {
      reenviarConfirmacao.mockResolvedValue('ja-confirmado');
      const tela = await abrir();

      botaoDeReenvio(tela)!.click();
      await estabilizar();

      expect(secaoDoEmail(tela).textContent).not.toContain('não confirmado');
      expect(botaoDeReenvio(tela)).toBeNull();
    });
  });

  it('salva os dados pelo servico e mostra o resultado', async () => {
    carregar = vi.fn().mockResolvedValue(DADOS);
    atualizarDados = vi.fn().mockResolvedValue({ tipo: 'ok', dados: { ...DADOS, nome: 'Ana', regiao: 'Recife/PE' } });
    const tela = await abrir();

    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Editar')!.click();
    await estabilizar();
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await estabilizar();

    expect(atualizarDados).toHaveBeenCalledWith({ nome: 'Ana Maria da Silva', cep: null });
    expect(termos(tela)['Região']).toBe('Recife/PE');
  });

  it.each([
    [{ tipo: 'invalido', erros: [{ campo: 'cep', mensagem: 'deve ter 8 dígitos' }] }, 'Este campo deve ter 8 dígitos.'],
    [{ tipo: 'falha', mensagem: 'Não foi possível salvar agora.' }, 'Não foi possível salvar agora.'],
  ])('mantem o formulario quando o servico recusa', async (resultado, mensagem) => {
    carregar = vi.fn().mockResolvedValue(DADOS);
    atualizarDados = vi.fn().mockResolvedValue(resultado);
    const tela = await abrir();

    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Editar')!.click();
    await estabilizar();
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await estabilizar();

    expect(tela.textContent).toContain(mensagem);
    expect(tela.querySelector('form')).not.toBeNull();
  });

  it('depois da troca de senha leva ao login com o aviso', async () => {
    carregar = vi.fn().mockResolvedValue(DADOS);
    trocarSenha = vi.fn().mockResolvedValue({ tipo: 'ok' });
    const tela = await abrir();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    tela.querySelector<HTMLButtonElement>('[aria-label="Trocar senha"]')!.click();
    await estabilizar();
    for (const [id, valor] of [['senha-atual', 'atual-do-teste-123'], ['senha-nova', 'nova-do-teste-1234'], ['senha-repetida', 'nova-do-teste-1234']]) {
      const campo = tela.querySelector<HTMLInputElement>(`#${id}`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    }
    tela.querySelectorAll('form')[0].dispatchEvent(new Event('submit'));
    await estabilizar();

    expect(trocarSenha).toHaveBeenCalledWith({ senhaAtual: 'atual-do-teste-123', novaSenha: 'nova-do-teste-1234' });
    expect(navegar).toHaveBeenCalledWith(['/entrar'], { queryParams: { motivo: 'senha-alterada' } });
  });

  it.each([
    [{ tipo: 'invalido', erros: [{ campo: 'senhaAtual', mensagem: 'não confere' }] }, 'Senha atual incorreta.'],
    [{ tipo: 'falha', mensagem: 'Não foi possível trocar agora.' }, 'Não foi possível trocar agora.'],
  ])('mantem o formulario da senha quando a troca nao passa', async (resultado, mensagem) => {
    carregar = vi.fn().mockResolvedValue(DADOS);
    trocarSenha = vi.fn().mockResolvedValue(resultado);
    const tela = await abrir();

    tela.querySelector<HTMLButtonElement>('[aria-label="Trocar senha"]')!.click();
    await estabilizar();
    for (const [id, valor] of [['senha-atual', 'atual-do-teste-123'], ['senha-nova', 'nova-do-teste-1234'], ['senha-repetida', 'nova-do-teste-1234']]) {
      const campo = tela.querySelector<HTMLInputElement>(`#${id}`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    }
    tela.querySelectorAll('form')[0].dispatchEvent(new Event('submit'));
    await estabilizar();

    expect(tela.textContent).toContain(mensagem);
  });

  it('conta sem senha pede o link de definicao', async () => {
    carregar = vi.fn().mockResolvedValue({ ...DADOS, temSenha: false });
    pedirDefinicaoDeSenha = vi.fn().mockResolvedValue('enviado');
    const tela = await abrir();

    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Enviar link')!.click();
    await estabilizar();

    expect(pedirDefinicaoDeSenha).toHaveBeenCalledTimes(1);
    expect(tela.textContent).toContain('Ele vale por 30 minutos.');
  });

  it('depois de excluir avisa e volta ao inicio', async () => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    carregar = vi.fn().mockResolvedValue(DADOS);
    excluirConta = vi.fn().mockResolvedValue({ tipo: 'ok' });
    const tela = await abrir();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const mostrar = vi.spyOn(TestBed.inject(AvisoService), 'mostrar');

    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Excluir conta')!.click();
    await estabilizar();
    const campo = tela.querySelector<HTMLInputElement>('#exclusao-senha')!;
    campo.value = 'atual-do-teste-123';
    campo.dispatchEvent(new Event('input'));
    tela.querySelector('dialog form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await estabilizar();

    expect(excluirConta).toHaveBeenCalledWith('atual-do-teste-123');
    expect(mostrar).toHaveBeenCalledWith('Conta excluída.', 'tranquilo');
    expect(navegar).toHaveBeenCalledWith('/');
  });
});

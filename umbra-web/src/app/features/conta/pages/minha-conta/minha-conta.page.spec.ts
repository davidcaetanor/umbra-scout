import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErroDaApi } from '../../../../core/erro';
import { ContaService } from '../../data/conta.service';
import { MinhaContaPage } from './minha-conta.page';

const DADOS = {
  nome: 'Ana Maria da Silva',
  email: 'ana@exemplo.com',
  emailConfirmado: true,
  regiao: null,
  membroDesde: '19 de novembro de 2026',
};

describe('MinhaContaPage', () => {
  let fixture: ComponentFixture<MinhaContaPage>;
  let carregar: ReturnType<typeof vi.fn>;
  let reenviarConfirmacao: ReturnType<typeof vi.fn>;

  async function estabilizar(): Promise<void> {
    await new Promise((pronto) => setTimeout(pronto));
    await fixture.whenStable();
  }

  async function abrir(): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [MinhaContaPage],
      providers: [{ provide: ContaService, useValue: { carregar, reenviarConfirmacao } }],
    });
    fixture = TestBed.createComponent(MinhaContaPage);
    await estabilizar();
    return fixture.nativeElement as HTMLElement;
  }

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
      Email: 'ana@exemplo.com',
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
      [...tela.querySelectorAll<HTMLButtonElement>('dd button')].find((botao) => botao.textContent?.includes('link')) ??
      null;

    beforeEach(() => {
      carregar = vi.fn().mockResolvedValue({ ...DADOS, emailConfirmado: false });
      reenviarConfirmacao = vi.fn();
    });

    it('marca o email e oferece reenviar o link', async () => {
      const tela = await abrir();

      expect(termos(tela)['Email']).toContain('não confirmado');
      expect(botaoDeReenvio(tela)).not.toBeNull();
    });

    it('avisa que o link foi enviado', async () => {
      reenviarConfirmacao.mockResolvedValue('enviado');
      const tela = await abrir();

      botaoDeReenvio(tela)!.click();
      await estabilizar();

      expect(reenviarConfirmacao).toHaveBeenCalledTimes(1);
      expect(tela.querySelector('dd [role="status"]')?.textContent).toBe('Link enviado.\nConfira também a caixa de spam.');
    });

    it('pede para aguardar acima do limite', async () => {
      reenviarConfirmacao.mockResolvedValue('aguarde');
      const tela = await abrir();

      botaoDeReenvio(tela)!.click();
      await estabilizar();

      expect(tela.querySelector('dd [role="status"]')?.textContent).toContain('Aguarde alguns minutos');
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

      expect(termos(tela)['Email']).toBe('ana@exemplo.com');
      expect(botaoDeReenvio(tela)).toBeNull();
    });
  });
});

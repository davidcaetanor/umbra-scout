import { AcompanhamentoDeSecao, ESPERA_MAXIMA_DA_ROLAGEM_MS } from './acompanhamento-de-secao';

describe('AcompanhamentoDeSecao', () => {
  let topos: Record<string, number>;
  let atual: string | undefined;
  let acompanhamento: AcompanhamentoDeSecao;

  function secao(id: string): HTMLElement {
    const elemento = document.createElement('section');
    elemento.id = id;
    elemento.getBoundingClientRect = () => ({ top: topos[id] }) as DOMRect;
    elemento.scrollIntoView = vi.fn();
    return elemento;
  }

  function rolar(): void {
    window.dispatchEvent(new Event('scroll'));
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((quadro) => {
      quadro(0);
      return 0;
    });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 5000 });
    Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: 0 });
    topos = { a: 100, b: 700, c: 1500 };
    acompanhamento = new AcompanhamentoDeSecao(window, ['a', 'b', 'c'].map(secao), (id) => (atual = id));
  });

  afterEach(() => {
    acompanhamento.encerrar();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('marca a ultima secao que passou do meio da tela', () => {
    expect(atual).toBe('a');

    topos = { a: -600, b: 300, c: 1000 };
    rolar();

    expect(atual).toBe('b');
  });

  it('perto do fim, a linha desce e passa pelas ultimas secoes na ordem', () => {
    Object.defineProperty(window, 'scrollY', { value: 3900 });
    topos = { a: -2000, b: 300, c: 650 };
    rolar();
    expect(atual).toBe('b');

    Object.defineProperty(window, 'scrollY', { value: 4100 });
    topos = { a: -2200, b: 100, c: 450 };
    rolar();
    expect(atual).toBe('c');
  });

  it('no fundo da pagina marca a ultima secao mesmo longe do meio da tela', () => {
    Object.defineProperty(window, 'scrollY', { value: 4200 });
    topos = { a: -2300, b: 0, c: 700 };
    rolar();

    expect(atual).toBe('c');
  });

  it('marca a secao escolhida mesmo quando ela nao chega ao meio da tela', () => {
    acompanhamento.irPara('c');
    topos = { a: -900, b: 200, c: 600 };
    rolar();

    expect(atual).toBe('c');
  });

  it('volta a acompanhar a rolagem depois que a rolagem do clique termina', () => {
    acompanhamento.irPara('c');
    window.dispatchEvent(new Event('scrollend'));
    topos = { a: -600, b: 300, c: 1000 };
    rolar();

    expect(atual).toBe('b');
  });

  it('libera o acompanhamento pelo prazo quando o navegador nao avisa o fim da rolagem', () => {
    acompanhamento.irPara('c');
    vi.advanceTimersByTime(ESPERA_MAXIMA_DA_ROLAGEM_MS);
    topos = { a: -600, b: 300, c: 1000 };
    rolar();

    expect(atual).toBe('b');
  });
});

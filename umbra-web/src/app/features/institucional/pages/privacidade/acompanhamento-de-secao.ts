export const ESPERA_MAXIMA_DA_ROLAGEM_MS = 1200;

export class AcompanhamentoDeSecao {
  private travadaEm: string | null = null;
  private liberacao: ReturnType<typeof setTimeout> | undefined;
  private quadroPendente = false;
  private readonly aoRolar = () => this.agendarMedida();
  private readonly aoTerminarRolagem = () => this.liberar();

  constructor(
    private readonly janela: Window,
    private readonly secoes: readonly HTMLElement[],
    private readonly aoMudar: (id: string) => void,
  ) {
    janela.addEventListener('scroll', this.aoRolar, { passive: true });
    janela.addEventListener('scrollend', this.aoTerminarRolagem);
    this.medir();
  }

  irPara(id: string): void {
    const secao = this.secoes.find((candidata) => candidata.id === id);
    if (!secao) {
      return;
    }
    this.travadaEm = id;
    this.aoMudar(id);
    const reduzido = this.janela.matchMedia('(prefers-reduced-motion: reduce)').matches;
    secao.scrollIntoView({ block: 'center', behavior: reduzido ? 'auto' : 'smooth' });
    secao.focus({ preventScroll: true });
    clearTimeout(this.liberacao);
    this.liberacao = setTimeout(() => this.liberar(), ESPERA_MAXIMA_DA_ROLAGEM_MS);
  }

  encerrar(): void {
    clearTimeout(this.liberacao);
    this.janela.removeEventListener('scroll', this.aoRolar);
    this.janela.removeEventListener('scrollend', this.aoTerminarRolagem);
  }

  private liberar(): void {
    this.travadaEm = null;
    clearTimeout(this.liberacao);
  }

  private agendarMedida(): void {
    if (this.travadaEm !== null || this.quadroPendente) {
      return;
    }
    this.quadroPendente = true;
    this.janela.requestAnimationFrame(() => {
      this.quadroPendente = false;
      this.medir();
    });
  }

  private medir(): void {
    if (this.travadaEm !== null) {
      return;
    }
    const linha = this.linhaDeReferencia();
    const atual = this.secoes.filter((secao) => secao.getBoundingClientRect().top <= linha).at(-1) ?? this.secoes[0];
    if (atual) {
      this.aoMudar(atual.id);
    }
  }

  private linhaDeReferencia(): number {
    const altura = this.janela.innerHeight;
    const restante = Math.max(0, this.janela.document.documentElement.scrollHeight - this.janela.scrollY - altura);
    return altura - Math.min(restante, altura / 2);
  }
}

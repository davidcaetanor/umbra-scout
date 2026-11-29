import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { Subject, catchError, concat, debounceTime, distinctUntilChanged, filter, map, of, startWith, switchMap } from 'rxjs';
import { digitadoAntesDaHidratacao } from '../../../../shared/hidratacao/digitado-antes-da-hidratacao';
import { estadoDoFluxo, mensagemDoErro } from '../../../../core/erro';
import { lerReais, reaisParaCampo } from '../../../../shared/formatacao/valor-em-reais';
import { EstadoMascote } from '../../../../shared/mascote/estado-mascote';
import { PreCarregamentoDaPose } from '../../../../shared/mascote/pre-carregamento-da-pose';
import { MascoteComponent } from '../../../../shared/mascote/mascote.component';
import { EstadoDoBloco, dadosDe } from '../../../../shared/ui/estado-do-bloco/estado-do-bloco';
import { EstadoDoBlocoComponent } from '../../../../shared/ui/estado-do-bloco/estado-do-bloco.component';
import { CardProdutoComponent } from '../../components/card-produto/card-produto.component';
import { PaginacaoComponent } from '../../components/paginacao/paginacao.component';
import { CatalogoService } from '../../data/catalogo.service';
import {
  CategoriaDeHardware,
  CodigoDaLoja,
  DESCONTOS_MINIMOS,
  FiltroDaBusca,
  ORDENACOES_SO_DE_JOGO,
  OrdenacaoDaBusca,
  TipoDeProduto,
} from '../../data/filtro-da-busca';
import { ResultadoDaBusca } from '../../data/resultado-da-busca';
import { ROTULO_DA_CATEGORIA, ROTULO_DA_LOJA, ROTULO_DA_ORDENACAO, ROTULO_DO_TIPO } from '../../data/rotulos';
import { EstadoDaBuscaExterna } from './estado-da-busca-externa';
import { ForaDoCatalogoComponent } from './fora-do-catalogo/fora-do-catalogo.component';
import {
  FILTRO_INICIAL,
  PRECO_MAXIMO_EM_CENTAVOS,
  admiteJogo,
  faixaInvertidaNaUrl,
  filtroDaUrl,
  foraNaUrl,
  lojasPara,
  mesmoFiltro,
  mesmosParametros,
  normalizarFiltro,
  normalizarTermo,
  ordenacaoAoBuscar,
  parametrosDaBusca,
  parametrosDoFiltro,
  situacaoDoTermo,
} from './filtro-da-url';

const ESPERA_DA_DIGITACAO_EM_MS = 300;
const SEM_BUSCA_EXTERNA: EstadoDaBuscaExterna = { tipo: 'inativa' };
const AVISO_DE_VALOR_INVALIDO = 'Use só números, como 49,90.';
const AVISO_DE_TETO = 'O preço vai até R$ 100.000,00.';
const AVISO_DE_FAIXA_INVERTIDA = 'O valor de "até" não pode ser menor que o de "de".';

function campoDoPreco(centavos: number | null): string {
  return centavos === null ? '' : reaisParaCampo(centavos);
}

@Component({
  selector: 'umbra-catalogo-page',
  imports: [CardProdutoComponent, EstadoDoBlocoComponent, ForaDoCatalogoComponent, MascoteComponent, PaginacaoComponent],
  templateUrl: './catalogo.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogoPage {
  private readonly digitadoAntes = digitadoAntesDaHidratacao('busca');
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogoService);
  private readonly digitacao = new Subject<string>();
  private readonly recarga = new Subject<void>();

  protected readonly tipos = Object.entries(ROTULO_DO_TIPO) as [TipoDeProduto, string][];
  protected readonly categorias = Object.entries(ROTULO_DA_CATEGORIA) as [CategoriaDeHardware, string][];
  protected readonly descontos = DESCONTOS_MINIMOS;
  protected readonly rotuloDaLoja = ROTULO_DA_LOJA;

  protected readonly filtro = toSignal(
    this.rota.queryParamMap.pipe(map(filtroDaUrl), distinctUntilChanged(mesmoFiltro)),
    { initialValue: FILTRO_INICIAL },
  );

  private readonly fora = toSignal(this.rota.queryParamMap.pipe(map(foraNaUrl), distinctUntilChanged()), {
    initialValue: false,
  });
  private readonly consultaExterna = computed(() => ({ filtro: this.filtro(), fora: this.fora() }), {
    equal: (a, b) => a.fora === b.fora && mesmoFiltro(a.filtro, b.filtro),
  });

  protected readonly ordenacoes = computed(() =>
    (Object.entries(ROTULO_DA_ORDENACAO) as [OrdenacaoDaBusca, string][]).filter(
      ([ordenacao]) => this.filtro().tipo === 'JOGO' || !ORDENACOES_SO_DE_JOGO.includes(ordenacao),
    ),
  );
  protected readonly lojas = computed(() => lojasPara(this.filtro().tipo));
  protected readonly filtrosAtivos = computed(() => {
    const filtro = this.filtro();
    return [filtro.precoMin, filtro.precoMax, filtro.descontoMin, filtro.loja].filter((valor) => valor !== null).length;
  });
  protected readonly avisoDoPreco = signal<string | null>(null);
  protected readonly campoDe = computed(() => campoDoPreco(this.filtro().precoMin));
  protected readonly campoAte = computed(() => campoDoPreco(this.filtro().precoMax));
  protected readonly filtrosVisiveis = signal(false);

  protected readonly textoDigitado = signal(this.digitadoAntes ?? this.filtro().termo ?? '');
  protected readonly situacaoDoTexto = computed(() => situacaoDoTermo(this.textoDigitado()));

  protected readonly resultado = toSignal(
    toObservable(this.filtro).pipe(
      switchMap((filtro) =>
        this.recarga.pipe(
          startWith(undefined),
          switchMap(() => estadoDoFluxo(this.catalogo.buscar(filtro), (dados) => dados.total === 0)),
        ),
      ),
    ),
    { initialValue: { tipo: 'carregando' } as EstadoDoBloco<ResultadoDaBusca> },
  );
  protected readonly dados = computed(() => dadosDe(this.resultado()));

  protected readonly buscaExterna = toSignal(
    toObservable(this.consultaExterna).pipe(
      switchMap(({ filtro, fora }) =>
        fora && filtro.termo !== null && admiteJogo(filtro) ? this.buscarForaDoCatalogo(filtro) : of(SEM_BUSCA_EXTERNA),
      ),
    ),
    { initialValue: SEM_BUSCA_EXTERNA },
  );

  protected readonly nadaEncontrado = computed(() => {
    if (this.resultado().tipo !== 'vazio') {
      return false;
    }
    const externa = this.buscaExterna();
    return (
      this.filtro().termo === null ||
      !admiteJogo(this.filtro()) ||
      externa.tipo === 'falhou' ||
      (externa.tipo === 'concluida' && externa.produtos.length === 0)
    );
  });

  protected readonly podeBuscarFora = computed(
    () =>
      this.filtro().termo !== null &&
      admiteJogo(this.filtro()) &&
      this.resultado().tipo === 'sucesso' &&
      this.buscaExterna().tipo === 'inativa',
  );

  protected readonly umbraDoCabecalho = computed((): EstadoMascote | null => {
    if (this.resultado().tipo === 'erro' || this.nadaEncontrado()) {
      return null;
    }
    return this.buscaExterna().tipo === 'buscando' ? 'buscando' : 'observando';
  });

  protected readonly contagem = computed(() => {
    const total = this.dados()?.total;
    if (total === undefined) {
      return '';
    }
    return total === 1 ? '1 produto encontrado' : `${total.toLocaleString('pt-BR')} produtos encontrados`;
  });

  constructor() {
    inject(PreCarregamentoDaPose).preCarregar('observando');
    afterNextRender(() => this.assumirTextoDigitadoAntesDaHidratacao());
    this.digitacao
      .pipe(
        map(normalizarTermo),
        debounceTime(ESPERA_DA_DIGITACAO_EM_MS),
        filter((termo) => ['vazio', 'valido'].includes(situacaoDoTermo(termo))),
        distinctUntilChanged(),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((texto) => {
        const termo = texto === '' ? null : texto;
        this.aplicar({ termo, ordenacao: ordenacaoAoBuscar(this.filtro(), termo), pagina: 0 }, true);
      });

    effect(() => {
      const termo = this.filtro().termo ?? '';
      untracked(() => {
        if (normalizarTermo(this.textoDigitado()) !== termo && situacaoDoTermo(this.textoDigitado()) !== 'curto') {
          this.textoDigitado.set(termo);
        }
      });
    });

    this.rota.queryParamMap.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((parametros) => this.limparUrl(parametros));

    effect(() => {
      const filtro = this.filtro();
      const resultado = this.resultado();
      untracked(() => this.reagirAoResultado(filtro, resultado));
    });
  }

  private limparUrl(parametros: ParamMap): void {
    const esperados = parametrosDaBusca(filtroDaUrl(parametros), foraNaUrl(parametros));
    if (mesmosParametros(parametros, esperados)) {
      return;
    }
    if (faixaInvertidaNaUrl(parametros)) {
      this.avisoDoPreco.set(AVISO_DE_FAIXA_INVERTIDA);
    }
    void this.router.navigate([], { relativeTo: this.rota, queryParams: esperados, replaceUrl: true });
  }

  private assumirTextoDigitadoAntesDaHidratacao(): void {
    if (this.digitadoAntes !== null && this.digitadoAntes !== (this.filtro().termo ?? '')) {
      this.digitar(this.digitadoAntes);
    }
  }

  protected digitar(texto: string): void {
    this.textoDigitado.set(texto);
    this.digitacao.next(texto);
  }

  protected escolherTipo(tipo: TipoDeProduto | null): void {
    this.aplicar({ tipo, categoria: tipo === 'HARDWARE' ? this.filtro().categoria : null, pagina: 0 });
  }

  protected escolherCategoria(valor: string): void {
    this.aplicar({ categoria: (valor || null) as CategoriaDeHardware | null, pagina: 0 });
  }

  protected escolherOrdenacao(valor: string): void {
    this.aplicar({ ordenacao: valor as OrdenacaoDaBusca, pagina: 0 });
  }

  protected escolherPreco(campo: 'precoMin' | 'precoMax', texto: string): void {
    const leitura = lerReais(texto);
    if (leitura.tipo === 'invalido') {
      this.avisoDoPreco.set(AVISO_DE_VALOR_INVALIDO);
      return;
    }
    const centavos = leitura.tipo === 'valido' ? leitura.centavos : null;
    if (centavos !== null && centavos > PRECO_MAXIMO_EM_CENTAVOS) {
      this.avisoDoPreco.set(AVISO_DE_TETO);
      return;
    }
    const proximo = { ...this.filtro(), [campo]: centavos };
    if (proximo.precoMin !== null && proximo.precoMax !== null && proximo.precoMax < proximo.precoMin) {
      this.avisoDoPreco.set(AVISO_DE_FAIXA_INVERTIDA);
      return;
    }
    this.avisoDoPreco.set(null);
    this.aplicar({ [campo]: centavos, pagina: 0 });
  }

  protected escolherDesconto(valor: string): void {
    this.aplicar({ descontoMin: valor === '' ? null : Number(valor), pagina: 0 });
  }

  protected escolherLoja(valor: string): void {
    this.aplicar({ loja: (valor || null) as CodigoDaLoja | null, pagina: 0 });
  }

  protected irParaPagina(pagina: number): void {
    this.aplicar({ pagina });
  }

  protected buscarFora(): void {
    this.pedirBuscaExterna(false);
  }

  protected limparFiltros(): void {
    this.textoDigitado.set('');
    this.avisoDoPreco.set(null);
    this.aplicar(FILTRO_INICIAL);
  }

  protected recarregar(): void {
    this.recarga.next();
  }

  private reagirAoResultado(filtro: FiltroDaBusca, resultado: EstadoDoBloco<ResultadoDaBusca>): void {
    if (resultado.tipo === 'sucesso' && filtro.pagina >= resultado.dados.totalDePaginas) {
      this.aplicar({ pagina: resultado.dados.totalDePaginas - 1 }, true);
    }
    if (resultado.tipo === 'vazio' && filtro.termo !== null && filtro.pagina === 0 && admiteJogo(filtro)) {
      this.pedirBuscaExterna(true);
    }
  }

  private pedirBuscaExterna(substituir: boolean): void {
    if (this.fora()) {
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: parametrosDaBusca(this.filtro(), true),
      replaceUrl: substituir,
    });
  }

  private buscarForaDoCatalogo(filtro: FiltroDaBusca) {
    return concat(
      of<EstadoDaBuscaExterna>({ tipo: 'buscando' }),
      this.catalogo.buscarForaDoCatalogo(filtro).pipe(
        map((produtos): EstadoDaBuscaExterna => ({ tipo: 'concluida', produtos })),
        catchError((erro: unknown) =>
          of<EstadoDaBuscaExterna>({ tipo: 'falhou', mensagem: mensagemDoErro(erro) ?? '' }),
        ),
      ),
    );
  }

  private aplicar(mudanca: Partial<FiltroDaBusca>, substituir = false): void {
    const proximo = normalizarFiltro({ ...this.filtro(), ...mudanca });
    if (mesmoFiltro(proximo, this.filtro())) {
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: parametrosDoFiltro(proximo),
      replaceUrl: substituir,
    });
  }
}

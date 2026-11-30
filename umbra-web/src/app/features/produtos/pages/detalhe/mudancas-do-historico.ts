import { diaEMes, diaMesEAno } from '../../../../shared/formatacao/data-curta';
import { reais } from '../../../../shared/formatacao/reais';
import { MudancaExibida } from '../../components/lista-de-mudancas/mudanca-exibida';
import { HistoricoDoProduto, MinimoDoHistorico, PontoDoHistorico, SerieDaLoja } from '../../data/historico-do-produto';

export const MUDANCAS_PARA_MOSTRAR_O_GRAFICO = 2;
export const VARIACAO_RELEVANTE = 0.05;

interface Mudanca {
  readonly instante: number;
  readonly de: number | null;
  readonly para: number | null;
  readonly cheioAntes: number | null;
  readonly cheio: number | null;
}

export function mudancas(pontos: readonly PontoDoHistorico[]): Mudanca[] {
  const resultado: Mudanca[] = [];
  pontos.forEach((ponto, posicao) => {
    const anterior = pontos[posicao - 1];
    if (anterior !== undefined && anterior.valorCentavos !== ponto.valorCentavos) {
      resultado.push({
        instante: ponto.instante,
        de: anterior.valorCentavos,
        para: ponto.valorCentavos,
        cheioAntes: anterior.valorOriginalCentavos ?? null,
        cheio: ponto.valorOriginalCentavos ?? null,
      });
    }
  });
  return resultado;
}

export function mostraGrafico(pontos: readonly PontoDoHistorico[]): boolean {
  return mudancas(pontos).length >= MUDANCAS_PARA_MOSTRAR_O_GRAFICO;
}

export function lojasQueMudaram(series: readonly SerieDaLoja[]): string[] {
  return series.filter((serie) => mudancas(serie.pontos).length > 0).map((serie) => serie.loja);
}

export function mudancasPorLoja(series: readonly SerieDaLoja[], minimo: MinimoDoHistorico | null = null): MudancaExibida[] {
  const lista = series
    .flatMap((serie) => mudancas(serie.pontos).map((mudanca) => ({ ...mudanca, loja: serie.loja })))
    .filter(relevante)
    .sort((a, b) => b.instante - a.instante || a.loja.localeCompare(b.loja));
  const daMinima = lista.find((mudanca) => minimo !== null && mudanca.para === minimo.valorCentavos && mudanca.loja === minimo.loja);
  return lista.map((mudanca) => ({
    data: diaEMes(mudanca.instante),
    texto: `${mudanca.loja} ${descricao(mudanca)}`,
    menor: mudanca === daMinima,
  }));
}

function relevante(mudanca: Mudanca): boolean {
  const { de, para } = mudanca;
  if (de === null || para === null || de === 0) {
    return true;
  }
  if (emPromocao(de, mudanca.cheioAntes) !== emPromocao(para, mudanca.cheio)) {
    return true;
  }
  return Math.abs(para - de) / de >= VARIACAO_RELEVANTE;
}

function emPromocao(valor: number, cheio: number | null): boolean {
  return cheio !== null && valor < cheio;
}

export function fraseSemGrafico(historico: HistoricoDoProduto): string | null {
  const desde = historico.observadoDesde;
  const lista = mudancas(historico.melhorPreco);
  if (desde === null || lista.length >= MUDANCAS_PARA_MOSTRAR_O_GRAFICO) {
    return null;
  }
  const unica = lista[0];
  if (unica === undefined) {
    return `Sem mudança de preço desde ${diaMesEAno(desde)}`;
  }
  return `Mudou uma vez: ${descricao(unica)} em ${diaEMes(unica.instante)}`;
}

function descricao(mudanca: Mudanca): string {
  const { de, para, cheioAntes, cheio } = mudanca;
  if (para === null) {
    return 'ficou indisponível';
  }
  if (de === null) {
    return `voltou com ${valor(para)}`;
  }
  if (cheio === null || cheioAntes === null) {
    return variacaoSimples(de, para);
  }
  if (emPromocao(para, cheio)) {
    const abaixo = `${Math.round(((cheio - para) / cheio) * 100)}% abaixo do preço cheio`;
    return emPromocao(de, cheioAntes)
      ? `mudou a promoção para ${valor(para)} (${abaixo})`
      : `entrou em promoção por ${valor(para)} (${abaixo})`;
  }
  if (emPromocao(de, cheioAntes) && cheio === cheioAntes) {
    return `encerrou a promoção e voltou ao preço cheio de ${valor(para)}`;
  }
  return `mudou o preço cheio para ${valor(para)}${percentual(cheioAntes, cheio)}`;
}

function variacaoSimples(de: number, para: number): string {
  const sentido = para < de ? 'caiu' : 'subiu';
  return `${sentido} para ${valor(para)}${percentual(de, para)}`;
}

function percentual(de: number, para: number): string {
  return de > 0 ? ` (${para < de ? '-' : '+'}${Math.round((Math.abs(para - de) / de) * 100)}%)` : '';
}

function valor(centavos: number): string {
  return centavos === 0 ? 'Grátis' : reais(centavos);
}

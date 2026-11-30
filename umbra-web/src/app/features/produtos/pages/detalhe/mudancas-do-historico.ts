import { diaEMes, diaMesEAno } from '../../../../shared/formatacao/data-curta';
import { reais } from '../../../../shared/formatacao/reais';
import { DestaqueDaMudanca, MudancaExibida, TomDoDestaque } from '../../components/lista-de-mudancas/mudanca-exibida';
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
    ...comLoja(mudanca.loja, descricao(mudanca)),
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
  return `Mudou uma vez: ${descricao(unica).texto} em ${diaEMes(unica.instante)}`;
}

interface Descricao {
  readonly texto: string;
  readonly destaque: DestaqueDaMudanca | null;
}

function comLoja(loja: string, { texto, destaque }: Descricao): Descricao {
  return { texto: `${loja} ${texto}`, destaque };
}

function semDestaque(texto: string): Descricao {
  return { texto, destaque: null };
}

function comDestaque(inicio: string, trecho: string, tom: TomDoDestaque | null): Descricao {
  return { texto: `${inicio} ${trecho}`, destaque: tom === null ? null : { trecho, tom } };
}

function descricao(mudanca: Mudanca): Descricao {
  const { de, para, cheioAntes, cheio } = mudanca;
  if (para === null) {
    return semDestaque('ficou indisponível');
  }
  if (de === null) {
    return semDestaque(`voltou com ${valor(para)}`);
  }
  if (cheio === null || cheioAntes === null) {
    return variacaoSimples(de, para);
  }
  if (emPromocao(para, cheio)) {
    const abaixo = `(${Math.round(((cheio - para) / cheio) * 100)}% abaixo do preço cheio)`;
    const inicio = emPromocao(de, cheioAntes) ? `mudou a promoção para ${valor(para)}` : `entrou em promoção por ${valor(para)}`;
    return comDestaque(inicio, abaixo, 'promocao');
  }
  if (emPromocao(de, cheioAntes) && cheio === cheioAntes) {
    return semDestaque(`encerrou a promoção e voltou ao preço cheio de ${valor(para)}`);
  }
  const inicio = `mudou o preço cheio para ${valor(para)}`;
  return cheioAntes > 0 ? comDestaque(inicio, percentual(cheioAntes, cheio), cheio > cheioAntes ? 'alta' : null) : semDestaque(inicio);
}

function variacaoSimples(de: number, para: number): Descricao {
  const sentido = para < de ? 'caiu' : 'subiu';
  const inicio = `${sentido} para ${valor(para)}`;
  return de > 0 ? semDestaque(`${inicio} ${percentual(de, para)}`) : semDestaque(inicio);
}

function percentual(de: number, para: number): string {
  return `(${para < de ? '-' : '+'}${Math.round((Math.abs(para - de) / de) * 100)}%)`;
}

function valor(centavos: number): string {
  return centavos === 0 ? 'Grátis' : reais(centavos);
}

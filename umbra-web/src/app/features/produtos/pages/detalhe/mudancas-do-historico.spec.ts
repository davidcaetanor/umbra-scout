import { HistoricoDoProduto, PontoDoHistorico } from '../../data/historico-do-produto';
import { DIA_MS } from './historico-exibido';
import {
  fraseSemGrafico,
  lojasQueMudaram,
  mostraGrafico,
  mudancas,
  mudancasPorLoja,
} from './mudancas-do-historico';

const FIM = Date.parse('2026-11-21T15:00:00Z');
const ponto = (dias: number, valorCentavos: number | null): PontoDoHistorico => ({ instante: FIM - dias * DIA_MS, valorCentavos });

const comCheio = (dias: number, valorCentavos: number | null, valorOriginalCentavos: number | null): PontoDoHistorico => ({
  ...ponto(dias, valorCentavos),
  valorOriginalCentavos,
});

const HISTORICO: HistoricoDoProduto = {
  periodo: '30d',
  consultadoEm: FIM,
  observadoDesde: FIM - 20 * DIA_MS,
  melhorPreco: [ponto(20, 9000)],
  porLoja: [],
  minimo: null,
};

describe('mudanças do histórico', () => {
  it('conta só as trocas de valor, inclusive para indisponível', () => {
    expect(mudancas([ponto(10, 100), ponto(8, 100), ponto(5, 200), ponto(2, null)])).toEqual([
      { instante: FIM - 5 * DIA_MS, de: 100, para: 200, cheioAntes: null, cheio: null },
      { instante: FIM - 2 * DIA_MS, de: 200, para: null, cheioAntes: null, cheio: null },
    ]);
  });

  it('mostra o gráfico a partir de duas mudanças', () => {
    expect(mostraGrafico([ponto(10, 100), ponto(5, 200)])).toBe(false);
    expect(mostraGrafico([ponto(10, 100), ponto(5, 200), ponto(2, 100)])).toBe(true);
  });

  it('separa as lojas que mudaram de preço', () => {
    expect(
      lojasQueMudaram([
        { loja: 'Steam', pontos: [ponto(10, 100), ponto(5, 90)] },
        { loja: 'GOG', pontos: [ponto(10, 100)] },
      ]),
    ).toEqual(['Steam']);
  });

  it('lista as mudanças mais recentes primeiro, com sentido, percentual e grátis', () => {
    const lista = mudancasPorLoja([
      { loja: 'Steam', pontos: [ponto(10, 30000), ponto(3, 7500), ponto(1, 0)] },
      { loja: 'GOG', pontos: [ponto(10, 7500), ponto(3, 29900), ponto(2, null), ponto(1, 8000)] },
    ]);

    expect(lista.map(({ data, texto }) => `${data} ${texto}`)).toEqual([
      '20/11 GOG voltou com R$ 80,00',
      '20/11 Steam caiu para Grátis (-100%)',
      '19/11 GOG ficou indisponível',
      '18/11 GOG subiu para R$ 299,00 (+299%)',
      '18/11 Steam caiu para R$ 75,00 (-75%)',
    ]);
  });

  it('com preço cheio, fala de promoção e nunca chama o fim dela de alta', () => {
    const lista = mudancasPorLoja([
      {
        loja: 'Steam',
        pontos: [comCheio(20, 24990, 24990), comCheio(14, 7497, 24990), comCheio(8, 12495, 24990), comCheio(1, 24990, 24990)],
      },
    ]);

    expect(lista.map(({ data, texto }) => `${data} ${texto}`)).toEqual([
      '20/11 Steam encerrou a promoção e voltou ao preço cheio de R$ 249,90',
      '13/11 Steam mudou a promoção para R$ 124,95 (50% abaixo do preço cheio)',
      '07/11 Steam entrou em promoção por R$ 74,97 (70% abaixo do preço cheio)',
    ]);
  });

  it('mudança do próprio preço cheio continua como alta ou queda', () => {
    const lista = mudancasPorLoja([{ loja: 'Steam', pontos: [comCheio(20, 19990, 19990), comCheio(5, 24990, 24990)] }]);

    expect(lista.map(({ texto }) => texto)).toEqual(['Steam mudou o preço cheio para R$ 249,90 (+25%)']);
  });

  it('destaca o percentual da promoção e só a alta do preço cheio', () => {
    const lista = mudancasPorLoja([
      { loja: 'Steam', pontos: [comCheio(30, 19990, 19990), comCheio(20, 24990, 24990), comCheio(10, 7497, 24990), comCheio(2, 24990, 24990)] },
      { loja: 'GOG', pontos: [comCheio(30, 24990, 24990), comCheio(25, 19990, 19990)] },
    ]);

    expect(lista.map(({ destaque }) => destaque ?? null)).toEqual([
      null,
      { trecho: '(70% abaixo do preço cheio)', tom: 'promocao' },
      { trecho: '(+25%)', tom: 'alta' },
      null,
    ]);
  });

  it('entrada e fim de promoção pequenos contam mesmo abaixo de 5%', () => {
    const lista = mudancasPorLoja([{ loja: 'Steam', pontos: [comCheio(20, 10000, 10000), comCheio(10, 9700, 10000), comCheio(2, 10000, 10000)] }]);

    expect(lista).toHaveLength(2);
  });

  it('frase sem gráfico com o fim da promoção', () => {
    const frase = fraseSemGrafico({ ...HISTORICO, melhorPreco: [comCheio(20, 7497, 24990), comCheio(1, 24990, 24990)] });

    expect(frase).toBe('Mudou uma vez: encerrou a promoção e voltou ao preço cheio de R$ 249,90 em 20/11');
  });

  it('deixa de fora variações abaixo de 5% e marca a mudança do menor preço', () => {
    const lista = mudancasPorLoja(
      [
        { loja: 'Steam', pontos: [ponto(10, 10000), ponto(8, 9700), ponto(6, 5000), ponto(4, 9000), ponto(2, 5000)] },
        { loja: 'GOG', pontos: [ponto(10, 6000), ponto(3, 5000)] },
      ],
      { valorCentavos: 5000, loja: 'Steam', em: FIM - 2 * DIA_MS },
    );

    expect(lista.map(({ data, texto, menor }) => `${data} ${texto}${menor ? ' *' : ''}`)).toEqual([
      '19/11 Steam caiu para R$ 50,00 (-44%) *',
      '18/11 GOG caiu para R$ 50,00 (-17%)',
      '17/11 Steam subiu para R$ 90,00 (+80%)',
      '15/11 Steam caiu para R$ 50,00 (-48%)',
    ]);
  });


  it('frase sem gráfico: sem mudança, uma mudança ou nenhuma frase', () => {
    expect(fraseSemGrafico(HISTORICO)).toBe('Sem mudança de preço desde 01/11/2026');
    expect(fraseSemGrafico({ ...HISTORICO, melhorPreco: [ponto(20, 9000), ponto(4, 9900)] })).toBe(
      'Mudou uma vez: subiu para R$ 99,00 (+10%) em 17/11',
    );
    expect(fraseSemGrafico({ ...HISTORICO, melhorPreco: [ponto(20, 9000), ponto(4, 9900), ponto(2, 9000)] })).toBeNull();
    expect(fraseSemGrafico({ ...HISTORICO, observadoDesde: null })).toBeNull();
  });
});

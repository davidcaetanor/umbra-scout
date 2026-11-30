import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Page, expect, test } from '@playwright/test';
import { API, USUARIO, comSessao } from './apoio/sessao';

const RAIZ_DO_FRONT = resolve(__dirname, '..');
const CLS_MAXIMO = 0.005;
const LARGURAS_DA_TELA = [360, 1280];
const UM_JOGO = {
  conteudo: [
    {
      id: 1,
      nome: 'Hollow Knight',
      tipo: 'JOGO',
      categoria: null,
      imagemUrl: null,
      melhorPreco: {
        coletadoEm: '2026-11-20T10:00:00Z',
        descontoPct: 50,
        expiraEm: null,
        gratuito: false,
        loja: 'Steam',
        situacao: 'vigente',
        url: 'https://store.steampowered.com/app/367520',
        valorCentavos: 2349,
        valorOriginalCentavos: 4699,
      },
    },
  ],
  externos: [],
  pagina: 0,
  tamanho: 20,
  totalElementos: 1,
  totalPaginas: 1,
};
const TEXTOS_QUE_DEPENDEM_DO_LOGIN = ['Entrar', 'Crie uma conta', 'Ver meus monitoramentos', USUARIO.nomeExibicao];

const PAGINAS = [
  { caminho: '/', titulo: 'Ofertas de jogos e hardware' },
  { caminho: '/catalogo', titulo: 'Catálogo' },
  { caminho: '/privacidade', titulo: 'Política de privacidade' },
];

function rotasPreRenderizadas(): string[] {
  const fonte = readFileSync(resolve(RAIZ_DO_FRONT, 'src/app/app.routes.server.ts'), 'utf8');
  const lista = /ROTAS_PRE_RENDERIZADAS = \[([^\]]*)\]/.exec(fonte)?.[1] ?? '';
  return [...lista.matchAll(/'([^']*)'/g)].map(([, rota]) => `/${rota}`);
}

async function medirCls(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const janela = window as unknown as { clsMedido: number };
    janela.clsMedido = 0;
    new PerformanceObserver((lista) => {
      for (const entrada of lista.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!entrada.hadRecentInput) {
          janela.clsMedido += entrada.value;
        }
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  return () => page.evaluate(() => (window as unknown as { clsMedido: number }).clsMedido);
}

async function segurarOPacote(page: Page): Promise<() => void> {
  let liberar: () => void = () => undefined;
  const liberado = new Promise<void>((resolver) => (liberar = resolver));
  await page.route(/\/main[^/]*\.js$/, async (pedido) => {
    await liberado;
    await pedido.continue();
  });
  return () => liberar();
}

function errosDeHidratacao(page: Page): string[] {
  const erros: string[] = [];
  page.on('console', (mensagem) => {
    const texto = mensagem.text();
    if (/NG0?5\d\d|hydrat/i.test(texto) && !texto.startsWith('Angular hydrated')) {
      erros.push(mensagem.text());
    }
  });
  page.on('pageerror', (erro) => erros.push(erro.message));
  return erros;
}

test.describe('T4.6d, pré-renderização sem efeito fantasma', () => {
  test('a lista de rotas pré-renderizadas é a das páginas medidas', () => {
    expect(rotasPreRenderizadas()).toEqual(PAGINAS.map(({ caminho }) => (caminho === '/' ? '/' : caminho)));
  });

  for (const { caminho, titulo } of PAGINAS) {
    test(`HTML de ${caminho} traz o título e nada que dependa do login`, async ({ request }) => {
      const html = await (await request.get(caminho)).text();

      expect(html).toContain(titulo);
      for (const texto of TEXTOS_QUE_DEPENDEM_DO_LOGIN) {
        expect(html).not.toContain(`>${texto}<`);
        expect(html).not.toContain(` ${texto} `);
      }
      const scriptsInline = [...html.matchAll(/<script(?![^>]*(?:\ssrc=|\stype="application\/json"))[^>]*>([\s\S]*?)<\/script>/g)];
      expect(scriptsInline.length).toBeGreaterThan(0);
      for (const [, conteudo] of scriptsInline) {
        expect(conteudo).toMatch(/jsaction|__jsaction_bootstrap|EventContract/);
      }
      expect(html).not.toMatch(/\son[a-z]+="/);
    });

    for (const largura of LARGURAS_DA_TELA) {
      for (const logado of [false, true]) {
        const quem = logado ? 'logado' : 'visitante';
        test(`${caminho} a ${largura} px como ${quem}: hidrata sem erro e preenche a vaga sem salto`, async ({ page }) => {
          await page.setViewportSize({ width: largura, height: 800 });
          await page.route(`${API}/**`, (pedido) => pedido.fulfill({ json: UM_JOGO }));
          if (logado) {
            await comSessao(page);
          }
          const erros = errosDeHidratacao(page);
          const cls = await medirCls(page);

          await page.goto(caminho);
          await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
          const conta = logado
            ? page.getByRole('button', { name: new RegExp(USUARIO.nomeExibicao) })
            : page.getByRole('link', { name: 'Entrar' });
          await expect(conta).toBeVisible();
          if (caminho === '/') {
            const convite = logado ? 'Ver meus monitoramentos' : 'Crie uma conta';
            await expect(page.getByRole('link', { name: convite })).toBeVisible();
          }
          await page.evaluate(() => document.fonts.ready);

          expect(erros).toEqual([]);
          expect(await cls()).toBeLessThanOrEqual(CLS_MAXIMO);
        });
      }
    }
  }

  test('clique no filtro antes da hidratação vale quando o Angular assume', async ({ page }) => {
    await page.route(`${API}/**`, (pedido) => pedido.fulfill({ json: UM_JOGO }));
    const liberar = await segurarOPacote(page);

    await page.goto('/catalogo', { waitUntil: 'commit' });
    await page.getByRole('button', { name: 'Jogos' }).click();
    liberar();

    await expect(page).toHaveURL(/tipo=JOGO/);
  });

  test('busca da inicial enviada antes da hidratação leva o termo ao catálogo', async ({ page }) => {
    await page.route(`${API}/**`, (pedido) => pedido.fulfill({ json: UM_JOGO }));
    const liberar = await segurarOPacote(page);

    await page.goto('/', { waitUntil: 'commit' });
    await page.getByRole('searchbox', { name: 'Buscar um jogo ou peça' }).fill('hollow');
    await page.getByRole('button', { name: 'Buscar' }).click();
    liberar();

    await expect(page).toHaveURL(/\/catalogo\?nome=hollow$/);
  });

  test('texto digitado na busca do catálogo antes da hidratação vira busca', async ({ page }) => {
    await page.route(`${API}/**`, (pedido) => pedido.fulfill({ json: UM_JOGO }));
    const liberar = await segurarOPacote(page);

    await page.goto('/catalogo', { waitUntil: 'commit' });
    await page.getByRole('searchbox', { name: 'Buscar por nome' }).fill('hollow');
    liberar();

    await expect(page).toHaveURL(/nome=hollow/);
  });
});

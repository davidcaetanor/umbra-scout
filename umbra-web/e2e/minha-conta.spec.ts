import { expect, test } from '@playwright/test';
import { API, USUARIO, comSessao } from './apoio/sessao';

const LARGURAS = [
  { nome: 'celular', width: 360, height: 800 },
  { nome: 'desktop', width: 1280, height: 900 },
];

test.describe('T5.2b, Minha conta', () => {
  for (const largura of LARGURAS) {
    test(`edita nome e CEP e o cabeçalho acompanha (${largura.nome})`, async ({ page }) => {
      await page.setViewportSize(largura);
      await comSessao(page);
      const corpos: unknown[] = [];
      await page.route(`${API}/usuarios/eu`, (rota) => {
        if (rota.request().method() === 'PATCH') {
          corpos.push(rota.request().postDataJSON());
          return rota.fulfill({
            json: { ...USUARIO, nomeExibicao: 'Beatriz Souza', cep: '01310100', cidade: 'São Paulo', uf: 'SP' },
          });
        }
        return rota.fulfill({ json: USUARIO });
      });

      await page.goto('/conta');
      await page.getByRole('button', { name: 'Editar' }).click();
      await page.getByLabel('Nome').fill('Beatriz Souza');
      await page.getByLabel('CEP (opcional)').fill('0131');
      await page.getByRole('button', { name: 'Salvar' }).click();
      await expect(page.getByText('O CEP tem 8 dígitos.')).toBeVisible();
      await expect(page.getByLabel('CEP (opcional)')).toBeFocused();
      expect(corpos).toHaveLength(0);

      await page.getByLabel('CEP (opcional)').fill('01310-100');
      await page.getByRole('button', { name: 'Salvar' }).click();

      await expect(page.getByRole('status').filter({ hasText: 'Dados salvos.' })).toBeVisible();
      await expect(page.getByText('São Paulo/SP')).toBeVisible();
      expect(corpos).toEqual([{ nomeExibicao: 'Beatriz Souza', cep: '01310100' }]);
      await expect(page.locator('header')).toContainText('Beatriz Souza');
      const larguraDaPagina = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(larguraDaPagina).toBeLessThanOrEqual(largura.width);
    });
  }

  test('erro ao carregar oferece tentar de novo', async ({ page }) => {
    await comSessao(page);
    let chamadas = 0;
    await page.route(`${API}/usuarios/eu`, (rota) => {
      chamadas += 1;
      return chamadas <= 2 ? rota.fulfill({ status: 500, json: { status: 500 } }) : rota.fulfill({ json: USUARIO });
    });

    await page.goto('/conta');
    await page.getByRole('button', { name: 'Tentar de novo' }).click();

    await expect(page.getByRole('button', { name: 'Editar' })).toBeVisible();
  });
});

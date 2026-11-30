import { expect, test } from '@playwright/test';

async function abrir(page: import('@playwright/test').Page, largura: number) {
  await page.setViewportSize({ width: largura, height: 800 });
  await page.goto('/privacidade');
  if (largura < 1024) {
    await page.locator('summary', { hasText: 'Nesta página' }).click();
  }
}

test.describe('T5.3, política de privacidade', () => {
  for (const largura of [375, 1280]) {
    test(`item do sumário em ${largura} px centraliza a seção sem sair da página`, async ({ page }) => {
      await abrir(page, largura);
      await page.getByRole('link', { name: 'Fora do Brasil', exact: true }).filter({ visible: true }).click();

      await expect(page).toHaveURL(/\/privacidade#fora-do-brasil$/);
      const secao = page.locator('#fora-do-brasil');
      await expect(secao).toBeFocused();
      await expect
        .poll(async () => {
          const caixa = await secao.boundingBox();
          return caixa ? Math.abs(caixa.y + caixa.height / 2 - 400) : Infinity;
        })
        .toBeLessThan(60);
    });
  }

  test('o sumário marca a seção clicada, inclusive as últimas, que não chegam ao meio', async ({ page }) => {
    await abrir(page, 1280);
    const sumario = page.getByRole('navigation', { name: 'Nesta página' });

    for (const rotulo of ['Seus direitos', 'Mudanças', 'Idade mínima', 'Quem cuida']) {
      await sumario.getByRole('link', { name: rotulo, exact: true }).click();
      await expect(sumario.locator('a[aria-current="location"]')).toHaveText(rotulo);
      await page.waitForTimeout(1300);
      await expect(sumario.locator('a[aria-current="location"]')).toHaveText(rotulo);
    }
  });

  test('a rolagem manual move a marca para a seção no meio da tela', async ({ page }) => {
    await abrir(page, 1280);
    await page.locator('#seguranca').evaluate((secao) => secao.scrollIntoView({ block: 'center' }));

    await expect(page.getByRole('navigation', { name: 'Nesta página' }).locator('a[aria-current="location"]')).toHaveText('Segurança');
  });

  test('a leitura clara troca as cores sem mover nada e volta na próxima visita', async ({ page }) => {
    await abrir(page, 1280);
    const titulo = page.getByRole('heading', { level: 1 });
    const antes = await titulo.boundingBox();
    const chave = page.getByRole('switch', { name: 'Leitura clara' });

    await chave.click();

    await expect(chave).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('article')).toHaveCSS('background-color', 'rgb(245, 246, 248)');
    await expect(titulo).toHaveCSS('color', 'rgb(20, 22, 27)');
    expect(await titulo.boundingBox()).toEqual(antes);

    await page.reload();
    await expect(page.getByRole('switch', { name: 'Leitura clara' })).toHaveAttribute('aria-checked', 'true');
  });
});

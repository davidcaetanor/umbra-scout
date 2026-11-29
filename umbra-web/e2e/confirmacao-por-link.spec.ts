import { expect, test } from '@playwright/test';
import { API, comSessao } from './apoio/sessao';

const TOKEN = 'A'.repeat(43);

test.describe('T5.2b, confirmação por link', () => {
  test('troca de email confirma no clique, tira o token da barra e encerra a sessão', async ({ page }) => {
    await comSessao(page);
    const corpos: unknown[] = [];
    const referers: (string | undefined)[] = [];
    await page.route(`${API}/auth/email/troca/confirmar`, (rota) => {
      corpos.push(rota.request().postDataJSON());
      referers.push(rota.request().headers()['referer']);
      return rota.fulfill({ status: 204 });
    });

    await page.goto(`/confirmar-troca-de-email#token=${TOKEN}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Confirmar novo email' })).toBeVisible();
    await expect(page).toHaveURL(/\/confirmar-troca-de-email$/);
    expect(corpos).toHaveLength(0);

    await page.getByRole('button', { name: 'Confirmar novo email' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Email trocado' })).toBeVisible();
    expect(corpos).toEqual([{ token: TOKEN }]);
    expect(referers.every((referer) => !referer?.includes(TOKEN))).toBe(true);
    expect(await page.evaluate(() => window.localStorage.getItem('umbra.sessao.token'))).toBeNull();
  });

  test('email tomado por outra conta explica e mantém o botão', async ({ page }) => {
    await page.route(`${API}/auth/email/troca/confirmar`, (rota) =>
      rota.fulfill({ status: 409, contentType: 'application/problem+json', body: JSON.stringify({ status: 409 }) }),
    );

    await page.goto(`/confirmar-troca-de-email#token=${TOKEN}`);
    await page.getByRole('button', { name: 'Confirmar novo email' }).click();

    await expect(page.getByText('Este email passou a ser usado por outra conta.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirmar novo email' })).toBeVisible();
  });

  test('exclusão pelo link apaga no clique e oferece voltar ao início', async ({ page }) => {
    const corpos: unknown[] = [];
    await page.route(`${API}/auth/conta/excluir`, (rota) => {
      corpos.push(rota.request().postDataJSON());
      return rota.fulfill({ status: 204 });
    });

    await page.goto(`/confirmar-exclusao#token=${TOKEN}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Excluir sua conta' })).toBeVisible();
    await expect(page).toHaveURL(/\/confirmar-exclusao$/);
    expect(corpos).toHaveLength(0);

    await page.getByRole('button', { name: 'Excluir para sempre' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Conta excluída' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ir para o início' })).toBeVisible();
    expect(corpos).toEqual([{ token: TOKEN }]);
  });
});

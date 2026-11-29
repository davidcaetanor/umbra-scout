import { expect, test } from '@playwright/test';
import { API, esperarOAngularAssumir } from './apoio/sessao';
import { OUTRA_SENHA_VALIDA } from './apoio/senhas';

const TOKEN = 'Tq3vVv0f2mJqk9cX8b7Zq1W4e5R6t7Y8u9I0o1P2a3S';

test.describe('T5.2b, recuperação de senha', () => {
  test('do login ao pedido do link, com a mesma resposta para qualquer email', async ({ page }) => {
    const pedidos: unknown[] = [];
    await page.route(`${API}/auth/senha/esqueci`, (rota) => {
      pedidos.push(rota.request().postDataJSON());
      return rota.fulfill({ status: 202 });
    });

    await page.goto('/entrar');
    await esperarOAngularAssumir(page);
    await page.getByRole('link', { name: 'Esqueci minha senha' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Esqueci minha senha' })).toBeVisible();

    await page.getByLabel('Email').fill('ana@exemplo.com');
    await page.getByRole('button', { name: 'Enviar link' }).click();

    await expect(page.getByText('Se houver conta com este email, o link chega em alguns minutos.')).toBeVisible();
    expect(pedidos).toEqual([{ email: 'ana@exemplo.com' }]);
  });

  test('o link grava a senha nova sem o token na barra nem no Referer', async ({ page }) => {
    const corpos: unknown[] = [];
    const referers: (string | undefined)[] = [];
    await page.route(`${API}/auth/senha/redefinir`, (rota) => {
      corpos.push(rota.request().postDataJSON());
      referers.push(rota.request().headers()['referer']);
      return rota.fulfill({ status: 204 });
    });

    await page.goto(`/redefinir-senha#token=${TOKEN}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Nova senha' })).toBeVisible();
    await expect(page).toHaveURL(/\/redefinir-senha$/);

    await page.getByLabel('Nova senha', { exact: true }).fill(OUTRA_SENHA_VALIDA);
    await page.getByLabel('Repita a nova senha').fill(OUTRA_SENHA_VALIDA);
    await page.getByRole('button', { name: 'Salvar nova senha' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Senha alterada' })).toBeVisible();
    expect(corpos).toEqual([{ token: TOKEN, novaSenha: OUTRA_SENHA_VALIDA }]);
    expect(referers.every((referer) => !referer?.includes(TOKEN))).toBe(true);
  });

  test('link recusado oferece pedir outro', async ({ page }) => {
    await page.route(`${API}/auth/senha/redefinir`, (rota) =>
      rota.fulfill({
        status: 400,
        contentType: 'application/problem+json',
        body: JSON.stringify({ status: 400, detail: 'Link inválido ou vencido.' }),
      }),
    );

    await page.goto(`/redefinir-senha#token=${TOKEN}`);
    await page.getByLabel('Nova senha', { exact: true }).fill(OUTRA_SENHA_VALIDA);
    await page.getByLabel('Repita a nova senha').fill(OUTRA_SENHA_VALIDA);
    await page.getByRole('button', { name: 'Salvar nova senha' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Link sem validade' })).toBeVisible();
    await page.getByRole('link', { name: 'Pedir outro link' }).click();
    await expect(page).toHaveURL(/\/esqueci-senha$/);
  });
});

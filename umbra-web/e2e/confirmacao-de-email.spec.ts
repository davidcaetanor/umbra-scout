import { expect, test } from '@playwright/test';
import { API, USUARIO, comSessao, esperarOAngularAssumir } from './apoio/sessao';
import { OUTRA_SENHA_VALIDA, SENHA_VALIDA } from './apoio/senhas';

const TOKEN = 'Tq3vVv0f2mJqk9cX8b7Zq1W4e5R6t7Y8u9I0o1P2a3S';
const NAO_CONFIRMADO = { ...USUARIO, emailConfirmado: false };

test.describe('T5.2c, confirmação do email', () => {
  test('o link confirma só no clique, sai da barra e não vaza o token no Referer', async ({ page }) => {
    const corpos: unknown[] = [];
    const referers: (string | undefined)[] = [];
    await page.route(`${API}/auth/email/confirmar`, async (rota) => {
      corpos.push(rota.request().postDataJSON());
      referers.push(await rota.request().headerValue('referer') ?? undefined);
      await rota.fulfill({ status: 204 });
    });

    await page.goto(`/confirmar-email#token=${TOKEN}`);
    await esperarOAngularAssumir(page);

    await expect(page).toHaveURL(/\/confirmar-email$/);
    expect(corpos).toEqual([]);

    await page.getByRole('button', { name: 'Confirmar email' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Email confirmado' })).toBeVisible();
    expect(corpos).toEqual([{ token: TOKEN }]);
    expect(referers.every((referer) => !referer?.includes(TOKEN))).toBe(true);
  });

  test('link recusado orienta a pedir outro', async ({ page }) => {
    await page.route(`${API}/auth/email/confirmar`, (rota) =>
      rota.fulfill({ status: 400, json: { status: 400, detail: 'Link inválido ou vencido.' } }),
    );

    await page.goto(`/confirmar-email#token=${TOKEN}`);
    await page.getByRole('button', { name: 'Confirmar email' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Link sem validade' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Entrar', exact: true }).last()).toHaveAttribute(
      'href',
      '/entrar?returnUrl=%2Fconta',
    );
  });

  test('conta sem email confirmado vê o aviso e reenvia o link em Minha conta', async ({ page }) => {
    await comSessao(page);
    await page.route(`${API}/usuarios/eu`, (rota) => rota.fulfill({ json: NAO_CONFIRMADO }));
    let reenvios = 0;
    await page.route(`${API}/usuarios/eu/confirmacao-de-email`, (rota) => {
      reenvios += 1;
      return reenvios === 1
        ? rota.fulfill({ status: 202 })
        : rota.fulfill({ status: 429, headers: { 'Retry-After': '60' }, json: { status: 429 } });
    });

    await page.goto('/catalogo');
    const aviso = page.getByRole('region', { name: 'Email não confirmado' });
    await expect(aviso).toContainText('Confirme seu email para receber os avisos de preço.');

    await aviso.getByRole('link', { name: 'Ir para Minha conta' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Minha conta' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Email não confirmado' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Reenviar link' }).click();
    await expect(page.getByText('Link enviado. Confira também a caixa de spam.')).toBeVisible();

    await page.getByRole('button', { name: 'Reenviar link' }).click();
    await expect(page.getByText('Aguarde alguns minutos para pedir outro link.')).toBeVisible();
  });

  test('cadastro recusa a senha repetida diferente sem chamar a API', async ({ page }) => {
    let cadastros = 0;
    await page.route(`${API}/auth/cadastro`, (rota) => {
      cadastros += 1;
      return rota.fulfill({ status: 201, json: { id: 7 } });
    });

    await page.goto('/cadastro');
    await page.getByLabel('Nome').fill('Ana');
    await page.getByLabel('Email').fill('ana@exemplo.com');
    await page.getByLabel('Senha', { exact: true }).fill(SENHA_VALIDA);
    await page.getByLabel('Repita a senha').fill(OUTRA_SENHA_VALIDA);
    await page.getByRole('button', { name: 'Criar conta' }).click();

    await expect(page.getByText('As senhas não são iguais.')).toBeVisible();
    await expect(page.getByLabel('Repita a senha')).toBeFocused();
    expect(cadastros).toBe(0);
  });
});

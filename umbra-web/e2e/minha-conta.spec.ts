import { expect, test } from '@playwright/test';
import { API, USUARIO, comSessao } from './apoio/sessao';
import { OUTRA_SENHA_VALIDA, SENHA_VALIDA } from './apoio/senhas';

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

  test('troca a senha, encerra a sessão e leva ao login com o aviso', async ({ page }) => {
    await comSessao(page);
    await page.route(`${API}/usuarios/eu`, (rota) => rota.fulfill({ json: { ...USUARIO, temSenha: true } }));
    let tentativas = 0;
    await page.route(`${API}/usuarios/eu/senha`, (rota) => {
      tentativas += 1;
      return tentativas === 1
        ? rota.fulfill({
            status: 400,
            contentType: 'application/problem+json',
            body: JSON.stringify({ status: 400, erros: [{ campo: 'senhaAtual', mensagem: 'não confere' }] }),
          })
        : rota.fulfill({ status: 204 });
    });

    await page.goto('/conta');
    await page.getByRole('button', { name: 'Trocar senha' }).click();
    await page.getByLabel('Senha atual').fill(SENHA_VALIDA);
    await page.getByLabel('Nova senha', { exact: true }).fill(OUTRA_SENHA_VALIDA);
    await page.getByLabel('Repita a nova senha').fill(OUTRA_SENHA_VALIDA);
    await page.getByRole('button', { name: 'Trocar senha' }).click();
    await expect(page.getByText('Senha atual incorreta.')).toBeVisible();
    await expect(page.getByLabel('Senha atual')).toBeFocused();

    await page.getByLabel('Senha atual').fill(`${SENHA_VALIDA}-corrigida`);
    await page.getByRole('button', { name: 'Trocar senha' }).click();

    await expect(page).toHaveURL(/\/entrar\?motivo=senha-alterada/);
    await expect(page.getByText('Senha alterada.')).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem('umbra.sessao.token'))).toBeNull();
  });

  test('conta só externa pede o link para criar senha', async ({ page }) => {
    await comSessao(page);
    await page.route(`${API}/usuarios/eu`, (rota) => rota.fulfill({ json: { ...USUARIO, temSenha: false } }));
    let pedidos = 0;
    await page.route(`${API}/usuarios/eu/senha/definicao`, (rota) => {
      pedidos += 1;
      return rota.fulfill({ status: 202 });
    });

    await page.goto('/conta');
    await expect(page.getByRole('button', { name: 'Trocar senha' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Enviar link para criar senha' }).click();

    await expect(page.getByText('Ele vale por 30 minutos.')).toBeVisible();
    expect(pedidos).toBe(1);
  });

  test('pede a troca de email com a senha atual e mostra o pedido pendente', async ({ page }) => {
    await comSessao(page);
    await page.route(`${API}/usuarios/eu`, (rota) => rota.fulfill({ json: { ...USUARIO, temSenha: true } }));
    const pedidos: unknown[] = [];
    await page.route(`${API}/usuarios/eu/email`, (rota) => {
      pedidos.push(rota.request().postDataJSON());
      return pedidos.length === 1
        ? rota.fulfill({ status: 409, contentType: 'application/problem+json', body: JSON.stringify({ status: 409 }) })
        : rota.fulfill({ status: 202 });
    });

    await page.goto('/conta');
    await page.getByRole('button', { name: 'Trocar email' }).click();
    await page.getByLabel('Novo email').fill('tomado@exemplo.com');
    await page.getByLabel('Senha atual').fill(SENHA_VALIDA);
    await page.getByRole('button', { name: 'Enviar link' }).click();
    await expect(page.getByText('Este campo já é usado por outra conta.')).toBeVisible();

    await page.getByLabel('Novo email').fill('novo@exemplo.com');
    await page.getByRole('button', { name: 'Enviar link' }).click();

    await expect(page.getByText('Enviamos um link para novo@exemplo.com.')).toBeVisible();
    expect(pedidos).toEqual([
      { novoEmail: 'tomado@exemplo.com', senhaAtual: SENHA_VALIDA },
      { novoEmail: 'novo@exemplo.com', senhaAtual: SENHA_VALIDA },
    ]);
  });

  test('exclui a conta com a senha, encerra a sessão e volta ao início', async ({ page }) => {
    await comSessao(page);
    await page.route(`${API}/usuarios/eu`, (rota) =>
      rota.request().method() === 'DELETE' ? rota.fulfill({ status: 204 }) : rota.fulfill({ json: { ...USUARIO, temSenha: true } }),
    );

    await page.goto('/conta');
    await page.getByRole('button', { name: 'Excluir conta' }).click();
    const dialogo = page.getByRole('alertdialog', { name: 'Excluir sua conta?' });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('button', { name: 'Cancelar' })).toBeFocused();

    await dialogo.getByLabel('Digite sua senha para confirmar').fill(SENHA_VALIDA);
    await dialogo.getByRole('button', { name: 'Excluir para sempre' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText('Conta excluída.')).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem('umbra.sessao.token'))).toBeNull();
  });
});

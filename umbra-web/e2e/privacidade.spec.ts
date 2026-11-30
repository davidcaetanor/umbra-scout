import { expect, test } from '@playwright/test';

test.describe('T5.3, política de privacidade', () => {
  for (const largura of [375, 1280]) {
    test(`item do sumário em ${largura} px leva à seção sem sair da página`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 800 });
      await page.goto('/privacidade');
      if (largura < 1024) {
        await page.getByText('Nesta página', { exact: true }).click();
      }
      await page.getByRole('link', { name: 'Seus direitos', exact: true }).filter({ visible: true }).click();

      await expect(page).toHaveURL(/\/privacidade#seus-direitos$/);
      await expect(page.getByRole('heading', { level: 1, name: 'Política de privacidade' })).toBeAttached();
      await expect(page.locator('#seus-direitos')).toBeInViewport();
      await expect(page.locator('#seus-direitos')).toBeFocused();
    });
  }
});

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CANAL_DO_TITULAR, LINKEDIN_DO_AUTOR, PrivacidadePage, SECOES_DA_POLITICA } from './privacidade.page';

describe('PrivacidadePage', () => {
  async function abrir(): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PrivacidadePage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('cada item do sumario aponta para uma secao existente', async () => {
    const tela = await abrir();

    const ids = [...tela.querySelectorAll('section[id]')].map((secao) => secao.id);
    expect(ids).toEqual(SECOES_DA_POLITICA.map((secao) => secao.id));
    const alvos = [...tela.querySelectorAll('nav[aria-label="Nesta página"] a')].map((a) => a.getAttribute('href'));
    expect(alvos).toEqual(ids.map((id) => `/privacidade#${id}`));
  });

  it('mostra o controlador, o canal do titular e a data de vigencia', async () => {
    const tela = await abrir();

    expect(tela.querySelector('h1')?.textContent?.trim()).toBe('Política de privacidade');
    const autor = tela.querySelector<HTMLAnchorElement>('a.nome-do-autor');
    expect(autor?.textContent?.replace(/\s+/g, ' ').trim()).toBe('David S Caetano Ribeiro (LinkedIn, abre em nova aba)');
    expect(autor?.getAttribute('href')).toBe(LINKEDIN_DO_AUTOR);
    expect(autor?.getAttribute('target')).toBe('_blank');
    expect(autor?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(tela.textContent).toContain('VIGENTE DESDE 30/11/2026');
    const contatos = [...tela.querySelectorAll('a[href^="mailto:"]')].map((a) => a.getAttribute('href'));
    expect(contatos).toContain(`mailto:${CANAL_DO_TITULAR}`);
  });

  it('marca so a primeira secao como atual antes da rolagem', async () => {
    const tela = await abrir();

    const atuais = tela.querySelectorAll('nav[aria-label="Nesta página"] a[aria-current="location"]');
    expect(atuais).toHaveLength(1);
    expect(atuais[0].getAttribute('href')).toBe('/privacidade#quem-cuida');
  });
});

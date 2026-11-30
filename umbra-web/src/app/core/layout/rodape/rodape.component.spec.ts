import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RodapeComponent } from './rodape.component';

describe('RodapeComponent', () => {
  async function abrir(): Promise<HTMLAnchorElement[]> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(RodapeComponent);
    await fixture.whenStable();
    return [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];
  }

  it('leva a politica de privacidade e ao codigo', async () => {
    const links = await abrir();

    expect(links.map((a) => [a.textContent?.replace(/\s+/g, ' ').trim(), a.getAttribute('href')])).toEqual([
      ['Política de privacidade', '/privacidade'],
      ['Código no GitHub (abre em nova aba)', 'https://github.com/davidcaetanor/umbra-scout'],
    ]);
  });

  it('abre o GitHub em nova aba sem dar acesso a esta', async () => {
    const [politica, github] = await abrir();

    expect(politica.getAttribute('target')).toBeNull();
    expect(github.getAttribute('target')).toBe('_blank');
    expect(github.getAttribute('rel')).toBe('noopener noreferrer');
  });
});

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RodapeComponent } from './rodape.component';

describe('RodapeComponent', () => {
  it('leva a politica de privacidade e ao codigo', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(RodapeComponent);
    await fixture.whenStable();

    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')].map((a) => [
      a.textContent?.trim(),
      a.getAttribute('href'),
    ]);
    expect(links).toEqual([
      ['Política de privacidade', '/privacidade'],
      ['Código no GitHub', 'https://github.com/davidcaetanor/umbra-scout'],
    ]);
  });
});

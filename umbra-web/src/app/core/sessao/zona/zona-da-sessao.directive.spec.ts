import { Component, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ZonaDaSessaoDirective } from './zona-da-sessao.directive';

@Component({
  imports: [ZonaDaSessaoDirective],
  template: `<div class="vaga"><span *umbraZonaDaSessao>Entrar</span></div>`,
})
class Hospedeiro {}

async function montar(plataforma: 'browser' | 'server') {
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: plataforma }] });
  const fixture = TestBed.createComponent(Hospedeiro);
  const vaga = (fixture.nativeElement as HTMLElement).querySelector('.vaga');
  return { fixture, vaga };
}

describe('ZonaDaSessaoDirective', () => {
  it('no navegador preenche a vaga depois da primeira pintura', async () => {
    const { fixture, vaga } = await montar('browser');

    await fixture.whenStable();

    expect(vaga?.textContent).toBe('Entrar');
  });

  it('nao preenche duas vezes', async () => {
    const { fixture, vaga } = await montar('browser');

    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(vaga?.querySelectorAll('span')).toHaveLength(1);
  });

  it('na pre-renderizacao deixa a vaga vazia', async () => {
    const { fixture, vaga } = await montar('server');

    await fixture.whenStable();

    expect(vaga?.textContent).toBe('');
  });
});

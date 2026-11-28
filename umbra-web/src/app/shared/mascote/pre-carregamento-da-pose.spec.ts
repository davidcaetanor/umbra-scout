import { TestBed } from '@angular/core/testing';
import { PreCarregamentoDaPose } from './pre-carregamento-da-pose';

function linksDePreCarga(): HTMLLinkElement[] {
  return [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"]')];
}

describe('PreCarregamentoDaPose', () => {
  afterEach(() => linksDePreCarga().forEach((link) => link.remove()));

  it('pede a folha da pose com prioridade alta', () => {
    TestBed.inject(PreCarregamentoDaPose).preCarregar('observando');

    const [link] = linksDePreCarga();
    expect(link.getAttribute('href')).toBe('/mascote/v1/spritesheets/observando-south.png');
    expect(link.getAttribute('fetchpriority')).toBe('high');
  });

  it('nao repete o pedido da mesma pose', () => {
    const servico = TestBed.inject(PreCarregamentoDaPose);

    servico.preCarregar('observando');
    servico.preCarregar('observando');
    servico.preCarregar('acenando');

    expect(linksDePreCarga()).toHaveLength(2);
  });
});

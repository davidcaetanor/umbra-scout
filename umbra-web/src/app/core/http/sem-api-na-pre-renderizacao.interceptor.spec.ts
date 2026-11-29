import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { semApiNaPreRenderizacaoInterceptor } from './sem-api-na-pre-renderizacao.interceptor';

function configurar(plataforma: 'browser' | 'server') {
  TestBed.configureTestingModule({
    providers: [
      { provide: PLATFORM_ID, useValue: plataforma },
      provideHttpClient(withInterceptors([semApiNaPreRenderizacaoInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  return { http: TestBed.inject(HttpClient), controle: TestBed.inject(HttpTestingController) };
}

describe('semApiNaPreRenderizacaoInterceptor', () => {
  it('na pre-renderizacao termina sem pedir nada a API', () => {
    const { http, controle } = configurar('server');
    const recebido = vi.fn();
    const terminou = vi.fn();

    http.get('/produtos/destaques').subscribe({ next: recebido, complete: terminou });

    controle.expectNone('/produtos/destaques');
    expect(recebido).not.toHaveBeenCalled();
    expect(terminou).toHaveBeenCalled();
  });

  it('no navegador segue para a API', () => {
    const { http, controle } = configurar('browser');

    http.get('/produtos/destaques').subscribe();

    controle.expectOne('/produtos/destaques').flush({});
  });
});

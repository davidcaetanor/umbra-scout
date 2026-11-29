import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiConfiguration } from '../../../api/api-configuration';
import { CONFIGURACAO_AMBIENTE } from '../../../core/ambiente';
import { erroInterceptor } from '../../../core/http';
import { SessaoService } from '../../../core/sessao';
import { LinksDaContaService } from './links-da-conta.service';

const API = 'http://api.teste';

describe('LinksDaContaService', () => {
  let http: HttpTestingController;
  let links: LinksDaContaService;
  let sair: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sair = vi.fn();
    const api = new ApiConfiguration();
    api.rootUrl = API;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroInterceptor])),
        provideHttpClientTesting(),
        { provide: ApiConfiguration, useValue: api },
        { provide: CONFIGURACAO_AMBIENTE, useValue: { apiUrl: API, loginGoogle: false } },
        { provide: SessaoService, useValue: { sair } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    links = TestBed.inject(LinksDaContaService);
  });

  afterEach(() => http.verify());

  it('confirma a troca de email e encerra a sessao local', async () => {
    const resultado = links.confirmar('troca-de-email', 'token-do-link');
    const pedido = http.expectOne(`${API}/auth/email/troca/confirmar`);
    expect(pedido.request.body).toEqual({ token: 'token-do-link' });
    pedido.flush(null, { status: 204, statusText: 'ok' });

    expect(await resultado).toBe('confirmado');
    expect(sair).toHaveBeenCalledTimes(1);
  });

  it.each([
    [400, 'recusado'],
    [409, 'conflito'],
    [429, 'aguarde'],
    [500, 'falha'],
  ])('traduz %i como %s sem encerrar a sessao', async (status, esperado) => {
    const resultado = links.confirmar('troca-de-email', 'token-do-link');
    http.expectOne(`${API}/auth/email/troca/confirmar`).flush(null, { status, statusText: 'erro' });

    expect(await resultado).toBe(esperado);
    expect(sair).not.toHaveBeenCalled();
  });

  it('exclui a conta pelo link', async () => {
    const resultado = links.confirmar('exclusao', 'token-do-link');
    const pedido = http.expectOne(`${API}/auth/conta/excluir`);
    expect(pedido.request.body).toEqual({ token: 'token-do-link' });
    pedido.flush(null, { status: 204, statusText: 'ok' });

    expect(await resultado).toBe('confirmado');
    expect(sair).toHaveBeenCalledTimes(1);
  });
});

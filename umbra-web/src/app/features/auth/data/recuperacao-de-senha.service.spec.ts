import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiConfiguration } from '../../../api/api-configuration';
import { CONFIGURACAO_AMBIENTE } from '../../../core/ambiente';
import { erroInterceptor } from '../../../core/http';
import { SessaoService } from '../../../core/sessao';
import { RecuperacaoDeSenhaService } from './recuperacao-de-senha.service';

const API = 'http://api.teste';
const PROBLEMA = { 'Content-Type': 'application/problem+json' };

describe('RecuperacaoDeSenhaService', () => {
  let http: HttpTestingController;
  let recuperacao: RecuperacaoDeSenhaService;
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
    recuperacao = TestBed.inject(RecuperacaoDeSenhaService);
  });

  afterEach(() => http.verify());

  it('pede o link pelo email', async () => {
    const resultado = recuperacao.pedirLink('ana@exemplo.com');
    const pedido = http.expectOne(`${API}/auth/senha/esqueci`);
    expect(pedido.request.body).toEqual({ email: 'ana@exemplo.com' });
    pedido.flush(null, { status: 202, statusText: 'ok' });

    expect(await resultado).toBe('enviado');
  });

  it.each([
    [429, 'aguarde'],
    [500, 'falha'],
  ])('trata %i do pedido como %s', async (status, esperado) => {
    const resultado = recuperacao.pedirLink('ana@exemplo.com');
    http.expectOne(`${API}/auth/senha/esqueci`).flush(null, { status, statusText: 'erro' });

    expect(await resultado).toBe(esperado);
  });

  it('grava a senha nova e encerra a sessao local', async () => {
    const resultado = recuperacao.redefinir('token-do-link', 'senha-nova-do-teste');
    const pedido = http.expectOne(`${API}/auth/senha/redefinir`);
    expect(pedido.request.body).toEqual({ token: 'token-do-link', novaSenha: 'senha-nova-do-teste' });
    pedido.flush(null, { status: 204, statusText: 'ok' });

    expect(await resultado).toBe('redefinida');
    expect(sair).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ status: 400, detail: 'Link inválido ou vencido.' }, 400, 'recusado'],
    [{ status: 400, erros: [{ campo: 'novaSenha', mensagem: 'curta' }] }, 400, 'senha-recusada'],
    [{ status: 429 }, 429, 'aguarde'],
    [{ status: 500 }, 500, 'falha'],
  ])('traduz a recusa %j', async (corpo, status, esperado) => {
    const resultado = recuperacao.redefinir('token-do-link', 'senha-nova-do-teste');
    http.expectOne(`${API}/auth/senha/redefinir`).flush(JSON.stringify(corpo), { status, statusText: 'erro', headers: PROBLEMA });

    expect(await resultado).toBe(esperado);
    expect(sair).not.toHaveBeenCalled();
  });
});

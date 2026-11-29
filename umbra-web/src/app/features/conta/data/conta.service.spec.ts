import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiConfiguration } from '../../../api/api-configuration';
import { CONFIGURACAO_AMBIENTE } from '../../../core/ambiente';
import { erroInterceptor } from '../../../core/http';
import { SessaoService } from '../../../core/sessao';
import { ContaService } from './conta.service';

const API = 'http://api.teste';
const USUARIO = {
  id: 7,
  email: 'ana@exemplo.com',
  nomeExibicao: 'Ana Maria da Silva',
  cep: '01310100',
  cidade: 'São Paulo',
  uf: 'SP',
  criadoEm: '2026-11-19T12:00:00Z',
  emailConfirmado: false,
};

describe('ContaService', () => {
  let http: HttpTestingController;
  let conta: ContaService;
  let marcarEmailConfirmado: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    marcarEmailConfirmado = vi.fn();
    const api = new ApiConfiguration();
    api.rootUrl = API;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroInterceptor])),
        provideHttpClientTesting(),
        { provide: ApiConfiguration, useValue: api },
        { provide: CONFIGURACAO_AMBIENTE, useValue: { apiUrl: API, loginGoogle: false } },
        { provide: SessaoService, useValue: { marcarEmailConfirmado } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    conta = TestBed.inject(ContaService);
  });

  afterEach(() => http.verify());

  it('adapta o usuario para a tela com nome completo, regiao e data por extenso', async () => {
    const dados = conta.carregar();
    http.expectOne(`${API}/usuarios/eu`).flush(USUARIO);

    expect(await dados).toEqual({
      nome: 'Ana Maria da Silva',
      email: 'ana@exemplo.com',
      emailConfirmado: false,
      regiao: 'São Paulo/SP',
      membroDesde: '19 de novembro de 2026',
    });
  });

  it('deixa a regiao vazia sem cidade e UF', async () => {
    const dados = conta.carregar();
    http.expectOne(`${API}/usuarios/eu`).flush({ ...USUARIO, cep: '99999999', cidade: null, uf: null });

    expect((await dados).regiao).toBeNull();
  });

  it('reenvia o link de confirmacao', async () => {
    const resultado = conta.reenviarConfirmacao();
    const pedido = http.expectOne(`${API}/usuarios/eu/confirmacao-de-email`);
    expect(pedido.request.method).toBe('POST');
    pedido.flush(null, { status: 202, statusText: 'ok' });

    expect(await resultado).toBe('enviado');
  });

  it.each([
    [429, 'aguarde'],
    [500, 'falha'],
  ])('trata %i do reenvio como %s', async (status, esperado) => {
    const resultado = conta.reenviarConfirmacao();
    http.expectOne(`${API}/usuarios/eu/confirmacao-de-email`).flush(null, { status, statusText: 'erro' });

    expect(await resultado).toBe(esperado);
    expect(marcarEmailConfirmado).not.toHaveBeenCalled();
  });

  it('email ja confirmado no reenvio atualiza a sessao', async () => {
    const resultado = conta.reenviarConfirmacao();
    http.expectOne(`${API}/usuarios/eu/confirmacao-de-email`).flush(null, { status: 409, statusText: 'erro' });

    expect(await resultado).toBe('ja-confirmado');
    expect(marcarEmailConfirmado).toHaveBeenCalledTimes(1);
  });
});

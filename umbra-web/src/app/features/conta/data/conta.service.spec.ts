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
  temSenha: true,
};

describe('ContaService', () => {
  let http: HttpTestingController;
  let conta: ContaService;
  let marcarEmailConfirmado: ReturnType<typeof vi.fn>;
  let atualizarUsuario: ReturnType<typeof vi.fn>;
  let sair: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    marcarEmailConfirmado = vi.fn();
    atualizarUsuario = vi.fn();
    sair = vi.fn();
    const api = new ApiConfiguration();
    api.rootUrl = API;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroInterceptor])),
        provideHttpClientTesting(),
        { provide: ApiConfiguration, useValue: api },
        { provide: CONFIGURACAO_AMBIENTE, useValue: { apiUrl: API, loginGoogle: false } },
        { provide: SessaoService, useValue: { marcarEmailConfirmado, atualizarUsuario, sair } },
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
      temSenha: true,
      cep: '01310100',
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

  it('altera os dados e atualiza o nome na sessao', async () => {
    const resultado = conta.atualizarDados({ nome: 'Ana', cep: null });
    const pedido = http.expectOne(`${API}/usuarios/eu`);
    expect(pedido.request.method).toBe('PATCH');
    expect(pedido.request.body).toEqual({ nomeExibicao: 'Ana', cep: null });
    const resposta = { ...USUARIO, nomeExibicao: 'Ana', cep: null, cidade: null, uf: null };
    pedido.flush(resposta);

    const recebido = await resultado;
    expect(recebido.tipo === 'ok' && recebido.dados.nome).toBe('Ana');
    expect(atualizarUsuario).toHaveBeenCalledWith(resposta);
  });

  it('devolve os campos recusados pela API', async () => {
    const resultado = conta.atualizarDados({ nome: 'Ana', cep: '0131' });
    http.expectOne(`${API}/usuarios/eu`).flush(
      { status: 400, erros: [{ campo: 'cep', mensagem: 'deve ter 8 dígitos' }] },
      { status: 400, statusText: 'erro', headers: { 'Content-Type': 'application/problem+json' } },
    );

    expect(await resultado).toEqual({ tipo: 'invalido', erros: [{ campo: 'cep', mensagem: 'deve ter 8 dígitos' }] });
    expect(atualizarUsuario).not.toHaveBeenCalled();
  });

  it('traduz a falha em mensagem legivel', async () => {
    const resultado = conta.atualizarDados({ nome: 'Ana', cep: null });
    http.expectOne(`${API}/usuarios/eu`).flush(null, { status: 500, statusText: 'erro' });

    const recebido = await resultado;
    expect(recebido.tipo).toBe('falha');
  });

  it('troca a senha e encerra a sessao local', async () => {
    const resultado = conta.trocarSenha({ senhaAtual: 'atual-do-teste-123', novaSenha: 'nova-do-teste-1234' });
    const pedido = http.expectOne(`${API}/usuarios/eu/senha`);
    expect(pedido.request.method).toBe('PATCH');
    expect(pedido.request.body).toEqual({ senhaAtual: 'atual-do-teste-123', novaSenha: 'nova-do-teste-1234' });
    pedido.flush(null, { status: 204, statusText: 'ok' });

    expect(await resultado).toEqual({ tipo: 'ok' });
    expect(sair).toHaveBeenCalledTimes(1);
  });

  it('senha atual recusada nao encerra a sessao', async () => {
    const resultado = conta.trocarSenha({ senhaAtual: 'errada-do-teste-12', novaSenha: 'nova-do-teste-1234' });
    http.expectOne(`${API}/usuarios/eu/senha`).flush(
      { status: 400, erros: [{ campo: 'senhaAtual', mensagem: 'não confere' }] },
      { status: 400, statusText: 'erro', headers: { 'Content-Type': 'application/problem+json' } },
    );

    expect(await resultado).toEqual({ tipo: 'invalido', erros: [{ campo: 'senhaAtual', mensagem: 'não confere' }] });
    expect(sair).not.toHaveBeenCalled();
  });

  it.each([
    [202, 'enviado'],
    [429, 'aguarde'],
    [409, 'falha'],
  ])('pede o link de definicao e trata %i como %s', async (status, esperado) => {
    const resultado = conta.pedirDefinicaoDeSenha();
    const pedido = http.expectOne(`${API}/usuarios/eu/senha/definicao`);
    expect(pedido.request.method).toBe('POST');
    pedido.flush(null, { status, statusText: 'x' });

    expect(await resultado).toBe(esperado);
  });

  it('pede a troca de email', async () => {
    const resultado = conta.pedirTrocaDeEmail({ novoEmail: 'novo@exemplo.com', senhaAtual: 'atual-do-teste-123' });
    const pedido = http.expectOne(`${API}/usuarios/eu/email`);
    expect(pedido.request.body).toEqual({ novoEmail: 'novo@exemplo.com', senhaAtual: 'atual-do-teste-123' });
    pedido.flush(null, { status: 202, statusText: 'ok' });

    expect(await resultado).toEqual({ tipo: 'ok' });
  });

  it('email em uso vira recusa no campo do email novo', async () => {
    const resultado = conta.pedirTrocaDeEmail({ novoEmail: 'tomado@exemplo.com', senhaAtual: 'atual-do-teste-123' });
    http.expectOne(`${API}/usuarios/eu/email`).flush(null, { status: 409, statusText: 'erro' });

    expect(await resultado).toEqual({
      tipo: 'invalido',
      erros: [{ campo: 'novoEmail', mensagem: 'já é usado por outra conta' }],
    });
  });

  it('exclui a conta com a senha e encerra a sessao local', async () => {
    const resultado = conta.excluirConta('atual-do-teste-123');
    const pedido = http.expectOne(`${API}/usuarios/eu`);
    expect(pedido.request.method).toBe('DELETE');
    expect(pedido.request.body).toEqual({ senhaAtual: 'atual-do-teste-123' });
    pedido.flush(null, { status: 204, statusText: 'ok' });

    expect(await resultado).toEqual({ tipo: 'ok' });
    expect(sair).toHaveBeenCalledTimes(1);
  });

  it.each([
    [400, 'senha-recusada'],
    [500, 'falha'],
  ])('exclusao com %i vira %s sem sair', async (status, tipo) => {
    const resultado = conta.excluirConta('atual-do-teste-123');
    http.expectOne(`${API}/usuarios/eu`).flush(null, { status, statusText: 'erro' });

    expect((await resultado).tipo).toBe(tipo);
    expect(sair).not.toHaveBeenCalled();
  });

  it.each([
    [202, 'enviado'],
    [429, 'aguarde'],
    [500, 'falha'],
  ])('pede o link de exclusao e trata %i como %s', async (status, esperado) => {
    const resultado = conta.pedirExclusaoPorLink();
    http.expectOne(`${API}/usuarios/eu/exclusao`).flush(null, { status, statusText: 'x' });

    expect(await resultado).toBe(esperado);
  });
});

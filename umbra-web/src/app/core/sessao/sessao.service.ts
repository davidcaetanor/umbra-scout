import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { Api } from '../../api/api';
import { buscarUsuarioAtual } from '../../api/fn/usuario/buscar-usuario-atual';
import { UsuarioResponse } from '../../api/models/usuario-response';
import { casoDe } from '../erro';
import { nomeCurto } from './nome-curto';
import { TokenDaSessao } from './token-da-sessao';
import { UsuarioDaSessao } from './usuario-da-sessao';

@Injectable({ providedIn: 'root' })
export class SessaoService {
  private readonly api = inject(Api);
  private readonly tokenDaSessao = inject(TokenDaSessao);
  private readonly atual = signal<UsuarioDaSessao | null>(null);

  readonly usuario = this.atual.asReadonly();
  readonly autenticado = this.tokenDaSessao.autenticado;

  constructor() {
    effect(() => {
      const token = this.tokenDaSessao.token();
      untracked(() => (token === null ? this.atual.set(null) : void this.carregarUsuario(token)));
    });
  }

  entrar(token: string): void {
    this.tokenDaSessao.definir(token);
  }

  sair(): void {
    this.tokenDaSessao.limpar();
  }

  atualizarUsuario(resposta: UsuarioResponse): void {
    this.atual.set(paraUsuarioDaSessao(resposta));
  }

  marcarEmailConfirmado(): void {
    this.atual.update((usuario) => (usuario === null ? null : { ...usuario, emailConfirmado: true }));
  }

  private async carregarUsuario(token: string): Promise<void> {
    try {
      const resposta = await this.api.invoke(buscarUsuarioAtual);
      if (this.tokenDaSessao.token() === token) {
        this.atualizarUsuario(resposta);
      }
    } catch (erro) {
      if (casoDe(erro).tipo === 'nao-encontrado') {
        this.sair();
      }
    }
  }
}

function paraUsuarioDaSessao(resposta: UsuarioResponse): UsuarioDaSessao {
  return {
    nome: nomeCurto(resposta.nomeExibicao) || resposta.email,
    nomeCompleto: resposta.nomeExibicao,
    email: resposta.email,
    emailConfirmado: resposta.emailConfirmado,
  };
}

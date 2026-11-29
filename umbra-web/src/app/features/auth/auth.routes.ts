import { Routes } from '@angular/router';
import { CadastroPage } from './pages/cadastro/cadastro.page';
import { ConfirmarEmailPage } from './pages/confirmar-email/confirmar-email.page';
import { ConfirmarPorLinkPage } from './pages/confirmar-por-link/confirmar-por-link.page';
import { EntrarPage } from './pages/entrar/entrar.page';
import { EsqueciSenhaPage } from './pages/esqueci-senha/esqueci-senha.page';
import { RedefinirSenhaPage } from './pages/redefinir-senha/redefinir-senha.page';
import { RetornoPage } from './pages/retorno/retorno.page';

export const AUTH_ROUTES: Routes = [{ path: '', component: EntrarPage, title: 'Entrar' }];

export const CADASTRO_ROUTES: Routes = [{ path: '', component: CadastroPage, title: 'Criar conta' }];

export const RETORNO_ROUTES: Routes = [{ path: '', component: RetornoPage, title: 'Entrando' }];

export const CONFIRMACAO_ROUTES: Routes = [{ path: '', component: ConfirmarEmailPage, title: 'Confirmar email' }];

export const ESQUECI_SENHA_ROUTES: Routes = [{ path: '', component: EsqueciSenhaPage, title: 'Esqueci minha senha' }];

export const REDEFINICAO_ROUTES: Routes = [{ path: '', component: RedefinirSenhaPage, title: 'Nova senha' }];

export const EXCLUSAO_ROUTES: Routes = [
  { path: '', component: ConfirmarPorLinkPage, title: 'Excluir conta', data: { acao: 'exclusao' } },
];

export const TROCA_DE_EMAIL_ROUTES: Routes = [
  { path: '', component: ConfirmarPorLinkPage, title: 'Confirmar novo email', data: { acao: 'troca-de-email' } },
];

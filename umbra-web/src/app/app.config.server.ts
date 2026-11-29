import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { criarAppConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const CONFIGURACAO_DA_PRE_RENDERIZACAO = { apiUrl: 'http://pre-renderizacao.invalid', loginGoogle: false };

export const configuracaoDoServidor: ApplicationConfig = mergeApplicationConfig(
  criarAppConfig(CONFIGURACAO_DA_PRE_RENDERIZACAO),
  { providers: [provideServerRendering(withRoutes(serverRoutes))] },
);

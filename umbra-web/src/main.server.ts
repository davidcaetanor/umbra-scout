import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { configuracaoDoServidor } from './app/app.config.server';

const iniciar = (contexto: BootstrapContext) => bootstrapApplication(App, configuracaoDoServidor, contexto);

export default iniciar;

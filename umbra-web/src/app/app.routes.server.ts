import { RenderMode, ServerRoute } from '@angular/ssr';

export const ROTAS_PRE_RENDERIZADAS = ['', 'catalogo', 'privacidade'] as const;

export const serverRoutes: ServerRoute[] = [
  ...ROTAS_PRE_RENDERIZADAS.map((path): ServerRoute => ({ path, renderMode: RenderMode.Prerender })),
  { path: '**', renderMode: RenderMode.Client },
];

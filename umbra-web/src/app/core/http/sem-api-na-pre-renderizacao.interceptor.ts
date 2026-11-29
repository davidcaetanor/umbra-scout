import { isPlatformServer } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { EMPTY } from 'rxjs';

export const semApiNaPreRenderizacaoInterceptor: HttpInterceptorFn = (requisicao, proximo) =>
  isPlatformServer(inject(PLATFORM_ID)) ? EMPTY : proximo(requisicao);

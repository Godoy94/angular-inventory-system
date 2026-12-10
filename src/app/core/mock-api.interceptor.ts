import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { InjectionToken, inject } from '@angular/core';
import { delay, mergeMap, of, throwError, timer } from 'rxjs';
import { ApiError, MockBackend } from './mock-backend';

/** Latência simulada (ms). Nos testes pode ser zerada. */
export const API_LATENCY = new InjectionToken<{ min: number; max: number }>('API_LATENCY', {
  providedIn: 'root',
  factory: () => ({ min: 250, max: 650 }),
});

export const MOCK_BACKEND = new InjectionToken<MockBackend>('MOCK_BACKEND', {
  providedIn: 'root',
  factory: () => new MockBackend(),
});

/**
 * Intercepta chamadas a `/api/*` e responde a partir do backend em memória,
 * com latência artificial para exercitar estados de carregamento.
 */
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);

  const backend = inject(MOCK_BACKEND);
  const { min, max } = inject(API_LATENCY);
  const wait = max === 0 ? 0 : min + Math.random() * (max - min);
  const [path, search = ''] = req.urlWithParams.split('?');

  try {
    const result = backend.handle(req.method, path, new URLSearchParams(search), req.body);
    return of(new HttpResponse({ status: result.status, body: result.body, url: req.url })).pipe(delay(wait));
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    const message = error instanceof Error ? error.message : 'Erro interno';
    return timer(wait).pipe(
      mergeMap(() => throwError(() => new HttpErrorResponse({ status, error: { message }, url: req.url }))),
    );
  }
};

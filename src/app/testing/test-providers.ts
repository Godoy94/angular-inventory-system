import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { EnvironmentProviders, Provider } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideLocalePtBr } from '../core/locale';
import { API_LATENCY, MOCK_BACKEND, mockApiInterceptor } from '../core/mock-api.interceptor';
import { MockBackend } from '../core/mock-backend';

export const FIXED_NOW = new Date('2026-12-10T12:00:00-03:00').getTime();

/** Providers para testes: API em memória, sem latência, com um backend novo por teste. */
export function provideTestApi(): (Provider | EnvironmentProviders)[] {
  return [
    provideHttpClient(withInterceptors([mockApiInterceptor])),
    provideLocalePtBr(),
    provideRouter([], withComponentInputBinding()),
    { provide: API_LATENCY, useValue: { min: 0, max: 0 } },
    { provide: MOCK_BACKEND, useFactory: () => new MockBackend(FIXED_NOW) },
  ];
}

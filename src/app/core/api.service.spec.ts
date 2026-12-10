import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { provideTestApi } from '../testing/test-providers';
import { ApiService, errorMessage } from './api.service';

describe('ApiService (mock HTTP backend)', () => {
  let api: ApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestApi() });
    api = TestBed.inject(ApiService);
  });

  it('loads products, suppliers and movements over HttpClient', async () => {
    expect((await firstValueFrom(api.products())).length).toBeGreaterThan(20);
    expect((await firstValueFrom(api.suppliers())).length).toBeGreaterThan(0);
    expect((await firstValueFrom(api.movements())).length).toBeGreaterThan(0);
  });

  it('creates a product and reports the SKU as taken afterwards', async () => {
    const [supplier] = await firstValueFrom(api.suppliers());
    const input = { sku: 'TST-0001', name: 'Teste', category: 'Mercearia', supplierId: supplier.id, unit: 'un' as const, costPrice: 2, salePrice: 3, stock: 0, minStock: 1 };
    expect(await firstValueFrom(api.skuExists('TST-0001'))).toEqual({ exists: false });
    await firstValueFrom(api.createProduct(input));
    expect(await firstValueFrom(api.skuExists('tst-0001'))).toEqual({ exists: true });
  });

  it('surfaces business errors as HttpErrorResponse with a friendly message', async () => {
    const [product] = await firstValueFrom(api.products());
    const error = await firstValueFrom(api.registerMovement({ productId: product.id, type: 'saida', quantity: product.stock + 500, reason: 'teste' })).catch((e) => e);
    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect(error.status).toBe(422);
    expect(errorMessage(error)).toMatch(/saldo|estoque/i);
  });

  it('errorMessage falls back for unknown errors', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom');
    expect(errorMessage('x')).toBe('Erro inesperado');
  });
});

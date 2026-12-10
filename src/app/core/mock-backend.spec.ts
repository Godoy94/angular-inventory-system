import { ApiError, MockBackend } from './mock-backend';
import { ProductInput } from './models';
import { FIXED_NOW } from '../testing/test-providers';

const q = (s = '') => new URLSearchParams(s);

describe('MockBackend', () => {
  let backend: MockBackend;
  let draft: ProductInput;

  beforeEach(() => {
    backend = new MockBackend(FIXED_NOW);
    draft = {
      sku: 'NEW-0001',
      name: 'Produto novo',
      category: 'Mercearia',
      supplierId: backend.suppliers[0].id,
      unit: 'un',
      costPrice: 5,
      salePrice: 8,
      stock: 10,
      minStock: 4,
    };
  });

  it('lists seeded products, suppliers and movements', () => {
    expect((backend.handle('GET', '/api/products', q(), null).body as unknown[]).length).toBeGreaterThan(20);
    expect((backend.handle('GET', '/api/suppliers', q(), null).body as unknown[]).length).toBeGreaterThanOrEqual(5);
    expect((backend.handle('GET', '/api/movements', q(), null).body as unknown[]).length).toBeGreaterThan(50);
  });

  it('seeds some products below their minimum stock', () => {
    expect(backend.products.some((p) => p.stock <= p.minStock)).toBe(true);
  });

  it('creates a product and records an initial stock movement', () => {
    const before = backend.movements.length;
    const result = backend.handle('POST', '/api/products', q(), draft);
    expect(result.status).toBe(201);
    expect(backend.movements.length).toBe(before + 1);
    expect(backend.movements.at(-1)?.reason).toBe('Estoque inicial');
  });

  it('rejects duplicated SKU (case-insensitive) with 409', () => {
    backend.handle('POST', '/api/products', q(), draft);
    expect(() => backend.handle('POST', '/api/products', q(), { ...draft, sku: 'new-0001' })).toThrowError(
      expect.objectContaining({ status: 409 }),
    );
  });

  it('rejects a sale price that is not above cost', () => {
    expect(() => backend.handle('POST', '/api/products', q(), { ...draft, salePrice: 5 })).toThrowError(ApiError);
  });

  it('rejects an unknown supplier', () => {
    expect(() => backend.handle('POST', '/api/products', q(), { ...draft, supplierId: 'x' })).toThrowError(/Fornecedor/);
  });

  it('checks SKU availability and ignores the product being edited', () => {
    const existing = backend.products[0];
    expect(backend.handle('GET', '/api/products/sku-exists', q(`sku=${existing.sku}`), null).body).toEqual({ exists: true });
    expect(backend.handle('GET', '/api/products/sku-exists', q(`sku=${existing.sku}&excludeId=${existing.id}`), null).body).toEqual({ exists: false });
    expect(backend.handle('GET', '/api/products/sku-exists', q('sku=ZZZ-9999'), null).body).toEqual({ exists: false });
  });

  it('does not change stock when editing a product', () => {
    const p = backend.products[0];
    const result = backend.handle('PUT', `/api/products/${p.id}`, q(), { ...draft, sku: p.sku, stock: 9999 });
    expect((result.body as { stock: number }).stock).toBe(p.stock);
  });

  it('deletes a product and returns 404 afterwards', () => {
    const p = backend.products[0];
    expect(backend.handle('DELETE', `/api/products/${p.id}`, q(), null).status).toBe(204);
    expect(() => backend.handle('GET', `/api/products/${p.id}`, q(), null)).toThrowError(/não encontrado/);
  });

  describe('stock movements', () => {
    it('increases stock on entrada', () => {
      const p = backend.products[0];
      const { body } = backend.handle('POST', '/api/movements', q(), { productId: p.id, type: 'entrada', quantity: 5, reason: 'Compra' });
      const result = body as { product: { stock: number }; movement: { delta: number; balanceAfter: number } };
      expect(result.product.stock).toBe(p.stock + 5);
      expect(result.movement.delta).toBe(5);
    });

    it('decreases stock on saida and blocks negative balance', () => {
      const p = backend.products[0];
      const stock = p.stock;
      backend.handle('POST', '/api/movements', q(), { productId: p.id, type: 'saida', quantity: 1, reason: 'Venda' });
      expect(backend.products[0].stock).toBe(stock - 1);
      expect(() =>
        backend.handle('POST', '/api/movements', q(), { productId: p.id, type: 'saida', quantity: stock + 100, reason: 'Venda' }),
      ).toThrowError(expect.objectContaining({ status: 422 }));
    });

    it('sets the counted balance on ajuste and stores the delta', () => {
      const p = backend.products[0];
      const target = p.stock + 3;
      const { body } = backend.handle('POST', '/api/movements', q(), { productId: p.id, type: 'ajuste', quantity: target, reason: 'Inventário' });
      expect((body as { movement: { delta: number } }).movement.delta).toBe(3);
      expect(backend.products[0].stock).toBe(target);
    });

    it('filters history by product', () => {
      const p = backend.products[0];
      const list = backend.handle('GET', '/api/movements', q(`productId=${p.id}`), null).body as { productId: string }[];
      expect(list.length).toBeGreaterThan(0);
      expect(list.every((m) => m.productId === p.id)).toBe(true);
    });

    it('requires a positive quantity for entrada and saida', () => {
      const p = backend.products[0];
      expect(() => backend.handle('POST', '/api/movements', q(), { productId: p.id, type: 'entrada', quantity: 0, reason: 'x' })).toThrowError(ApiError);
      expect(() => backend.handle('POST', '/api/movements', q(), { productId: p.id, type: 'saida', quantity: -2, reason: 'x' })).toThrowError(ApiError);
    });

    it('falls back to a default reason when none is given', () => {
      const p = backend.products[0];
      const { body } = backend.handle('POST', '/api/movements', q(), { productId: p.id, type: 'entrada', quantity: 2, reason: '  ' });
      expect((body as { movement: { reason: string } }).movement.reason.length).toBeGreaterThan(0);
    });
  });

  describe('suppliers', () => {
    it('blocks deletion of a supplier with linked products', () => {
      const linked = backend.products[0].supplierId;
      expect(() => backend.handle('DELETE', `/api/suppliers/${linked}`, q(), null)).toThrowError(expect.objectContaining({ status: 409 }));
    });

    it('creates, updates and deletes a free supplier', () => {
      const input = { name: 'Nova Distribuidora', cnpj: '11.222.333/0001-81', contact: 'Ana', email: 'ana@nova.com', phone: '(11) 99999-0000', city: 'Cotia' };
      const created = backend.handle('POST', '/api/suppliers', q(), input).body as { id: string };
      const updated = backend.handle('PUT', `/api/suppliers/${created.id}`, q(), { ...input, city: 'São Paulo' }).body as { city: string };
      expect(updated.city).toBe('São Paulo');
      expect(backend.handle('DELETE', `/api/suppliers/${created.id}`, q(), null).status).toBe(204);
    });
  });

  it('returns 404 for unknown resources', () => {
    expect(() => backend.handle('GET', '/api/unknown', q(), null)).toThrowError(expect.objectContaining({ status: 404 }));
  });
});

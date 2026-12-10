import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { provideTestApi } from '../testing/test-providers';
import { InventoryStore } from './inventory.store';
import { ProductInput } from './models';

describe('InventoryStore', () => {
  let store: InventoryStore;

  const loaded = async () => {
    store.load();
    await vi.waitFor(() => expect(store.loaded()).toBe(true));
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: provideTestApi() });
    store = TestBed.inject(InventoryStore);
    await loaded();
  });

  it('loads all collections', () => {
    expect(store.products().length).toBeGreaterThan(20);
    expect(store.suppliers().length).toBeGreaterThan(0);
    expect(store.movements().length).toBeGreaterThan(0);
    expect(store.loading()).toBe(false);
  });

  it('computes stock value as the sum of stock times cost', () => {
    const expected = store.products().reduce((sum, p) => sum + p.stock * p.costPrice, 0);
    expect(store.stockValue()).toBeCloseTo(expected, 2);
    expect(store.saleValue()).toBeGreaterThan(store.stockValue());
    expect(store.potentialProfit()).toBeCloseTo(store.saleValue() - store.stockValue(), 2);
  });

  it('lists products at or below the minimum stock', () => {
    const low = store.lowStock();
    expect(low.length).toBeGreaterThan(0);
    expect(low.every((p) => p.stock <= p.minStock)).toBe(true);
  });

  it('summarises categories and ranks the top products by revenue', () => {
    const total = store.categorySummary().reduce((s, c) => s + c.value, 0);
    expect(total).toBeCloseTo(store.stockValue(), 1);
    const top = store.topProducts();
    expect(top.length).toBeLessThanOrEqual(5);
    for (let i = 1; i < top.length; i++) expect(top[i - 1].revenue).toBeGreaterThanOrEqual(top[i].revenue);
  });

  it('builds a 14-day flow series', () => {
    expect(store.dailyFlow()).toHaveLength(14);
  });

  it('updates the low-stock list after a saida drains a product', async () => {
    const target = store.products().find((p) => p.stock > p.minStock && p.stock > 0)!;
    const before = store.lowStock().length;
    await firstValueFrom(store.registerMovement({ productId: target.id, type: 'saida', quantity: target.stock, reason: 'Teste' }));
    expect(store.productById(target.id)?.stock).toBe(0);
    expect(store.lowStock().length).toBe(before + 1);
    expect(store.outOfStock()).toBeGreaterThan(0);
  });

  it('adds a movement to the history when registering', async () => {
    const p = store.products()[0];
    const before = store.movements().length;
    await firstValueFrom(store.registerMovement({ productId: p.id, type: 'entrada', quantity: 4, reason: 'Compra' }));
    expect(store.movements().length).toBe(before + 1);
  });

  it('saves, edits and deletes a product keeping state in sync', async () => {
    const input: ProductInput = { sku: 'STO-0001', name: 'Item', category: 'Limpeza', supplierId: store.suppliers()[0].id, unit: 'un', costPrice: 1, salePrice: 2, stock: 5, minStock: 1 };
    const created = await firstValueFrom(store.saveProduct(null, input));
    expect(store.productById(created.id)?.name).toBe('Item');
    await firstValueFrom(store.saveProduct(created.id, { ...input, name: 'Item editado' }));
    expect(store.productById(created.id)?.name).toBe('Item editado');
    await firstValueFrom(store.deleteProduct(created.id));
    expect(store.productById(created.id)).toBeUndefined();
  });

  it('does not delete a supplier that still has products', async () => {
    const supplierId = store.products()[0].supplierId;
    await expect(firstValueFrom(store.deleteSupplier(supplierId))).rejects.toMatchObject({ status: 409 });
    expect(store.suppliers().some((s) => s.id === supplierId)).toBe(true);
  });
});

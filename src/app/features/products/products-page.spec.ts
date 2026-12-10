import { TestBed } from '@angular/core/testing';
import { InventoryStore } from '../../core/inventory.store';
import { provideTestApi } from '../../testing/test-providers';
import { flush, q, qa, type } from '../../testing/dom';
import { ProductsPage } from './products-page';

async function setup() {
  TestBed.configureTestingModule({ providers: provideTestApi() });
  const store = TestBed.inject(InventoryStore);
  store.load();
  await vi.waitFor(() => expect(store.loaded()).toBe(true));
  const fixture = TestBed.createComponent(ProductsPage);
  fixture.detectChanges();
  return { fixture, store };
}

const names = (f: Parameters<typeof qa>[0]) => qa(f, 'tbody tr td:first-child strong').map((e) => e.textContent);

describe('ProductsPage', () => {
  it('renders the first page of products with pagination info', async () => {
    const { fixture, store } = await setup();
    expect(qa(fixture, 'tbody tr')).toHaveLength(10);
    expect(q(fixture, '.pagination__info')?.textContent).toContain(`de ${store.products().length}`);
  });

  it('filters by search term', async () => {
    const { fixture } = await setup();
    type(fixture, '#search', 'arroz');
    fixture.detectChanges();
    const rows = names(fixture);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((n) => /arroz/i.test(n ?? ''))).toBe(true);
  });

  it('filters by stock status', async () => {
    const { fixture, store } = await setup();
    type(fixture, '#f-status', 'baixo');
    fixture.detectChanges();
    expect(q(fixture, '.pagination__info')?.textContent).toContain(`de ${store.lowStock().length}`);
    expect(qa(fixture, '.badge--ok')).toHaveLength(0);
  });

  it('sorts by name when clicking the column header', async () => {
    const { fixture } = await setup();
    const before = names(fixture);
    qa<HTMLButtonElement>(fixture, '.sort-btn')[0].click();
    fixture.detectChanges();
    // coluna "Produto" já começa em ordem crescente; o clique alterna para decrescente
    const after = names(fixture);
    expect(after).not.toEqual(before);
    expect(after[0]!.localeCompare(after[after.length - 1]!, 'pt-BR')).toBeGreaterThan(0);
    expect(q(fixture, 'th[aria-sort=descending]')).not.toBeNull();
  });

  it('goes to the next page', async () => {
    const { fixture } = await setup();
    const first = names(fixture)[0];
    qa<HTMLButtonElement>(fixture, '.pagination__controls button')[1].click();
    fixture.detectChanges();
    expect(names(fixture)[0]).not.toBe(first);
    expect(q(fixture, '.pagination__controls span')?.textContent).toContain('Página 2');
  });

  it('confirms before deleting a product', async () => {
    const { fixture, store } = await setup();
    const total = store.products().length;
    qa<HTMLButtonElement>(fixture, 'tbody .btn--danger-text')[0].click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(q(fixture, 'dialog')).not.toBeNull();
    q<HTMLButtonElement>(fixture, '.btn--danger')!.click();
    await vi.waitFor(() => expect(store.products().length).toBe(total - 1));
    await flush(fixture);
    expect(q(fixture, 'dialog')).toBeNull();
  });
});

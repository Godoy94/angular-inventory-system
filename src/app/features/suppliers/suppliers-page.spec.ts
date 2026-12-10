import { TestBed } from '@angular/core/testing';
import { InventoryStore } from '../../core/inventory.store';
import { provideTestApi } from '../../testing/test-providers';
import { q, qa, type } from '../../testing/dom';
import { SuppliersPage } from './suppliers-page';

async function setup() {
  TestBed.configureTestingModule({ providers: provideTestApi() });
  const store = TestBed.inject(InventoryStore);
  store.load();
  await vi.waitFor(() => expect(store.loaded()).toBe(true));
  const fixture = TestBed.createComponent(SuppliersPage);
  fixture.detectChanges();
  return { fixture, store };
}

describe('SuppliersPage', () => {
  it('lists suppliers with their product counts', async () => {
    const { fixture, store } = await setup();
    expect(qa(fixture, 'tbody tr')).toHaveLength(store.suppliers().length);
    const total = qa(fixture, 'tbody td[data-label=Produtos]').reduce((sum, td) => sum + Number(td.textContent), 0);
    expect(total).toBe(store.products().length);
  });

  it('validates the CNPJ in the creation form', async () => {
    const { fixture } = await setup();
    qa<HTMLButtonElement>(fixture, '.page-header .btn--primary')[0].click();
    fixture.detectChanges();
    await fixture.whenStable();
    type(fixture, '#s-name', 'Distribuidora Teste');
    type(fixture, '#s-cnpj', '11.222.333/0001-82');
    type(fixture, '#s-email', 'contato@teste.com');
    fixture.detectChanges();
    expect(q(fixture, 'dialog')?.textContent).toContain('CNPJ inválido');
  });

  it('creates a supplier with valid data', async () => {
    const { fixture, store } = await setup();
    const total = store.suppliers().length;
    qa<HTMLButtonElement>(fixture, '.page-header .btn--primary')[0].click();
    fixture.detectChanges();
    await fixture.whenStable();
    type(fixture, '#s-name', 'Distribuidora Teste');
    type(fixture, '#s-cnpj', '11.222.333/0001-81');
    type(fixture, '#s-email', 'contato@teste.com');
    fixture.detectChanges();
    q<HTMLFormElement>(fixture, 'dialog form')!.dispatchEvent(new Event('submit'));
    await vi.waitFor(() => expect(store.suppliers().length).toBe(total + 1));
  });

  it('shows an error toast when deleting a supplier that has products', async () => {
    const { fixture, store } = await setup();
    const toasts = (await import('../../core/toast.service')).ToastService;
    const toast = TestBed.inject(toasts);
    qa<HTMLButtonElement>(fixture, 'tbody .btn--danger-text')[0].click();
    fixture.detectChanges();
    await fixture.whenStable();
    q<HTMLButtonElement>(fixture, 'dialog .btn--danger')!.click();
    await vi.waitFor(() => expect(toast.toasts().some((t) => t.kind === 'error')).toBe(true));
    expect(store.suppliers().length).toBeGreaterThan(0);
  });
});

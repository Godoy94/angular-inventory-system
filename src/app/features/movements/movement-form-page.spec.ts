import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { InventoryStore } from '../../core/inventory.store';
import { provideTestApi } from '../../testing/test-providers';
import { q, qa, type } from '../../testing/dom';
import { MovementFormPage } from './movement-form-page';

async function setup(inputs: Record<string, string> = {}) {
  TestBed.configureTestingModule({ providers: provideTestApi() });
  const store = TestBed.inject(InventoryStore);
  store.load();
  await vi.waitFor(() => expect(store.loaded()).toBe(true));
  const fixture = TestBed.createComponent(MovementFormPage);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return { fixture, store, router: TestBed.inject(Router) };
}

describe('MovementFormPage', () => {
  it('preselects product and type from query params', async () => {
    const { store, fixture } = await setup();
    const p = store.products()[0];
    fixture.componentRef.setInput('produto', p.id);
    fixture.componentRef.setInput('tipo', 'saida');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(q<HTMLSelectElement>(fixture, '#productId')!.value).toBe(p.id);
    expect(q(fixture, '.segmented label.active')?.textContent).toContain('Saída');
    expect(q(fixture, '.hint')?.textContent).toContain('Saldo atual');
  });

  it('previews the balance and blocks a saida above the available stock', async () => {
    const { store, fixture } = await setup();
    const p = store.products().find((x) => x.stock > 0)!;
    type(fixture, '#productId', p.id);
    qa<HTMLInputElement>(fixture, 'input[type=radio]')[1].click();
    type(fixture, '#quantity', String(p.stock + 10));
    type(fixture, '#reason', 'Venda balcão');
    fixture.detectChanges();
    expect(q(fixture, '#qty-err')?.textContent).toContain('maior que o saldo');
    const before = store.movements().length;
    q<HTMLFormElement>(fixture, 'form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(store.movements().length).toBe(before);
  });

  it('registers an entrada and updates the store', async () => {
    const { store, fixture, router } = await setup();
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const p = store.products()[0];
    type(fixture, '#productId', p.id);
    type(fixture, '#quantity', '7');
    type(fixture, '#reason', 'Compra NF 123');
    fixture.detectChanges();
    q<HTMLFormElement>(fixture, 'form')!.dispatchEvent(new Event('submit'));
    await vi.waitFor(() => expect(store.productById(p.id)?.stock).toBe(p.stock + 7));
    expect(navigate).toHaveBeenCalledWith('/movimentacoes');
  });
});

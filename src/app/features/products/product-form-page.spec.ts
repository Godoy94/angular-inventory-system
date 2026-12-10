import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { InventoryStore } from '../../core/inventory.store';
import { provideTestApi } from '../../testing/test-providers';
import { q, type } from '../../testing/dom';
import { ProductFormPage } from './product-form-page';

async function setup(id?: string) {
  TestBed.configureTestingModule({ providers: provideTestApi() });
  const store = TestBed.inject(InventoryStore);
  store.load();
  await vi.waitFor(() => expect(store.loaded()).toBe(true));
  const fixture = TestBed.createComponent(ProductFormPage);
  if (id) fixture.componentRef.setInput('id', id);
  fixture.detectChanges();
  return { fixture, store, router: TestBed.inject(Router) };
}


function fillValid(fixture: ReturnType<typeof TestBed.createComponent>, supplierId: string) {
  type(fixture, '#sku', 'NOV-0001');
  type(fixture, '#name', 'Produto de teste');
  type(fixture, '#supplierId', supplierId);
  type(fixture, '#costPrice', '10');
  type(fixture, '#salePrice', '15');
  type(fixture, '#stock', '12');
  type(fixture, '#minStock', '5');
  fixture.detectChanges();
}

describe('ProductFormPage', () => {
  it('shows required errors when submitting an empty form', async () => {
    const { fixture } = await setup();
    q<HTMLFormElement>(fixture, 'form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent!;
    expect(text).toContain('Informe o SKU');
    expect(text).toContain('Informe o nome');
    expect(text).toContain('Selecione um fornecedor');
  });

  it('flags a sale price that is not above cost (cross-field validator)', async () => {
    const { fixture } = await setup();
    type(fixture, '#costPrice', '20');
    type(fixture, '#salePrice', '18');
    fixture.detectChanges();
    expect(q(fixture, '#sale-err')?.textContent).toContain('maior que o custo');
    type(fixture, '#salePrice', '30');
    fixture.detectChanges();
    expect(q(fixture, '#sale-err')?.textContent).not.toContain('maior que o custo');
    expect(q(fixture, '.margin-box')?.textContent).toContain('33,3%');
  });

  it('rejects a SKU that already exists (async validator)', async () => {
    const { fixture, store } = await setup();
    type(fixture, '#sku', store.products()[0].sku);
    fixture.detectChanges();
    await vi.waitFor(
      () => {
        fixture.detectChanges();
        expect(q(fixture, '#sku-err')?.textContent).toContain('já está em uso');
      },
      { timeout: 2000 },
    );
  });

  it('creates a product and navigates back to the list', async () => {
    const { fixture, store, router } = await setup();
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const total = store.products().length;
    fillValid(fixture, store.suppliers()[0].id);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(q(fixture, '#sku-err')?.textContent).not.toContain('Verificando');
    }, { timeout: 2000 });
    q<HTMLFormElement>(fixture, 'form')!.dispatchEvent(new Event('submit'));
    await vi.waitFor(() => expect(store.products().length).toBe(total + 1));
    expect(navigate).toHaveBeenCalledWith('/produtos');
    expect(store.products()[0].sku).toBe('NOV-0001');
  });

  it('loads an existing product for editing and locks the stock field', async () => {
    const { fixture, store } = await setup(undefined);
    const product = store.products()[0];
    fixture.componentRef.setInput('id', product.id);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(q<HTMLInputElement>(fixture, '#name')!.value).toBe(product.name);
    expect(q<HTMLInputElement>(fixture, '#stock')!.disabled).toBe(true);
    expect(q(fixture, 'app-page-header h1')?.textContent).toContain('Editar produto');
  });
});

import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { InventoryStore } from '../../core/inventory.store';
import { CATEGORIES, ProductInput, UNITS, Unit } from '../../core/models';
import { marginPercent, markupPercent } from '../../core/stock';
import { ToastService } from '../../core/toast.service';
import { SKU_PATTERN, positiveNumber, salePriceAboveCost, uniqueSkuValidator } from '../../core/validators';
import { PageHeader } from '../../shared/page-header';

@Component({
  selector: 'app-product-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, DecimalPipe, PageHeader],
  template: `
    <app-page-header [title]="isEdit() ? 'Editar produto' : 'Novo produto'" subtitle="Preencha os dados do cadastro. O SKU deve ser único." />

    @if (isEdit() && store.loaded() && !current()) {
      <div class="state">
        <p>Produto não encontrado.</p>
        <a routerLink="/produtos" class="btn btn--primary">Voltar para produtos</a>
      </div>
    } @else {
      <form class="card form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-grid">
          <div class="field">
            <label for="sku">SKU</label>
            <input id="sku" class="input" formControlName="sku" autocomplete="off" placeholder="MER-0100" [attr.aria-invalid]="invalid('sku')" aria-describedby="sku-err" />
            <p id="sku-err" class="field__error" role="alert">
              @if (form.controls.sku.pending) {
                <span class="muted">Verificando disponibilidade…</span>
              } @else if (touched('sku')) {
                @if (form.controls.sku.hasError('required')) { Informe o SKU. }
                @else if (form.controls.sku.hasError('pattern')) { Use de 3 a 20 letras, números ou hífen. }
                @else if (form.controls.sku.hasError('skuTaken')) { Este SKU já está em uso por outro produto. }
              }
            </p>
          </div>

          <div class="field field--wide">
            <label for="name">Nome do produto</label>
            <input id="name" class="input" formControlName="name" [attr.aria-invalid]="invalid('name')" aria-describedby="name-err" />
            <p id="name-err" class="field__error" role="alert">
              @if (touched('name')) {
                @if (form.controls.name.hasError('required')) { Informe o nome. }
                @else if (form.controls.name.hasError('minlength')) { O nome precisa ter ao menos 3 caracteres. }
              }
            </p>
          </div>

          <div class="field">
            <label for="category">Categoria</label>
            <select id="category" class="input" formControlName="category">
              @for (c of categories; track c) {
                <option [value]="c">{{ c }}</option>
              }
            </select>
          </div>

          <div class="field">
            <label for="supplierId">Fornecedor</label>
            <select id="supplierId" class="input" formControlName="supplierId" [attr.aria-invalid]="invalid('supplierId')" aria-describedby="sup-err">
              <option value="">Selecione…</option>
              @for (s of store.suppliers(); track s.id) {
                <option [value]="s.id">{{ s.name }}</option>
              }
            </select>
            <p id="sup-err" class="field__error" role="alert">
              @if (touched('supplierId') && form.controls.supplierId.hasError('required')) { Selecione um fornecedor. }
            </p>
          </div>

          <div class="field">
            <label for="unit">Unidade</label>
            <select id="unit" class="input" formControlName="unit">
              @for (u of units; track u.value) {
                <option [value]="u.value">{{ u.label }}</option>
              }
            </select>
          </div>

          <div class="field">
            <label for="costPrice">Preço de custo (R$)</label>
            <input id="costPrice" type="number" step="0.01" min="0" class="input" formControlName="costPrice" [attr.aria-invalid]="invalid('costPrice')" aria-describedby="cost-err" />
            <p id="cost-err" class="field__error" role="alert">
              @if (touched('costPrice')) {
                @if (form.controls.costPrice.hasError('required')) { Informe o custo. }
                @else if (form.controls.costPrice.hasError('positive')) { O custo deve ser maior que zero. }
              }
            </p>
          </div>

          <div class="field">
            <label for="salePrice">Preço de venda (R$)</label>
            <input id="salePrice" type="number" step="0.01" min="0" class="input" formControlName="salePrice" [attr.aria-invalid]="invalid('salePrice') || priceError()" aria-describedby="sale-err" />
            <p id="sale-err" class="field__error" role="alert">
              @if (touched('salePrice') && form.controls.salePrice.hasError('required')) { Informe o preço de venda. }
              @else if (touched('salePrice') && form.controls.salePrice.hasError('positive')) { O preço deve ser maior que zero. }
              @else if (priceError()) { O preço de venda deve ser maior que o custo. }
            </p>
          </div>

          <div class="field">
            <label for="stock">{{ isEdit() ? 'Estoque atual' : 'Estoque inicial' }}</label>
            <input id="stock" type="number" step="any" min="0" class="input" formControlName="stock" [attr.aria-invalid]="invalid('stock')" aria-describedby="stock-err" />
            <p id="stock-err" class="field__error" role="alert">
              @if (touched('stock') && form.controls.stock.invalid) { Informe uma quantidade válida (0 ou mais). }
            </p>
            @if (isEdit()) {
              <p class="hint">Para alterar o saldo, registre uma movimentação.</p>
            }
          </div>

          <div class="field">
            <label for="minStock">Estoque mínimo</label>
            <input id="minStock" type="number" step="any" min="0" class="input" formControlName="minStock" [attr.aria-invalid]="invalid('minStock')" aria-describedby="min-err" />
            <p id="min-err" class="field__error" role="alert">
              @if (touched('minStock') && form.controls.minStock.invalid) { Informe o estoque mínimo (0 ou mais). }
            </p>
          </div>
        </div>

        <aside class="margin-box" aria-live="polite">
          <div><span class="muted">Margem sobre a venda</span><strong>{{ margin() === null ? '—' : (margin() | number: '1.1-1') + '%' }}</strong></div>
          <div><span class="muted">Markup sobre o custo</span><strong>{{ markup() === null ? '—' : (markup() | number: '1.1-1') + '%' }}</strong></div>
          <div><span class="muted">Lucro por unidade</span><strong>{{ profit() === null ? '—' : (profit() | currency: 'BRL') }}</strong></div>
        </aside>

        <div class="form-actions">
          <a routerLink="/produtos" class="btn btn--ghost">Cancelar</a>
          <button type="submit" class="btn btn--primary" [disabled]="saving()">{{ saving() ? 'Salvando…' : 'Salvar produto' }}</button>
        </div>
      </form>
    }
  `,
})
export class ProductFormPage {
  /** Parâmetro de rota :id (via withComponentInputBinding). */
  readonly id = input<string | undefined>();

  protected readonly store = inject(InventoryStore);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly categories = CATEGORIES;
  protected readonly units = UNITS;
  protected readonly saving = signal(false);
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly current = computed(() => this.store.productById(this.id()));

  protected readonly form = this.fb.group(
    {
      sku: this.fb.control('', {
        validators: [Validators.required, Validators.pattern(SKU_PATTERN)],
        asyncValidators: [uniqueSkuValidator(this.api, () => this.id() ?? null)],
        updateOn: 'change',
      }),
      name: this.fb.control('', [Validators.required, Validators.minLength(3)]),
      category: this.fb.control<string>(CATEGORIES[0]),
      supplierId: this.fb.control('', Validators.required),
      unit: this.fb.control<Unit>('un'),
      costPrice: this.fb.control<number | null>(null, [Validators.required, positiveNumber()]),
      salePrice: this.fb.control<number | null>(null, [Validators.required, positiveNumber()]),
      stock: this.fb.control<number | null>(0, [Validators.required, positiveNumber(true)]),
      minStock: this.fb.control<number | null>(0, [Validators.required, positiveNumber(true)]),
    },
    { validators: [salePriceAboveCost()] },
  );

  private readonly values = toSignal(this.form.valueChanges.pipe(startWith(this.form.getRawValue())), { initialValue: this.form.getRawValue() });
  private readonly numbers = computed(() => {
    const v = this.values();
    const cost = Number(v.costPrice);
    const sale = Number(v.salePrice);
    return v.costPrice && v.salePrice && cost > 0 && sale > 0 ? { cost, sale } : null;
  });
  protected readonly margin = computed(() => { const n = this.numbers(); return n ? marginPercent(n.cost, n.sale) : null; });
  protected readonly markup = computed(() => { const n = this.numbers(); return n ? markupPercent(n.cost, n.sale) : null; });
  protected readonly profit = computed(() => { const n = this.numbers(); return n ? n.sale - n.cost : null; });

  constructor() {
    effect(() => {
      const product = this.current();
      if (product) {
        untracked(() => {
          this.form.reset({
            sku: product.sku,
            name: product.name,
            category: product.category,
            supplierId: product.supplierId,
            unit: product.unit,
            costPrice: product.costPrice,
            salePrice: product.salePrice,
            stock: product.stock,
            minStock: product.minStock,
          });
          // O saldo só muda por movimentações.
          this.form.controls.stock.disable();
        });
      }
    });
  }

  protected touched(name: keyof typeof this.form.controls) {
    const c = this.form.controls[name];
    return c.touched || c.dirty;
  }
  protected invalid(name: keyof typeof this.form.controls) {
    const c = this.form.controls[name];
    return (c.touched || c.dirty) && c.invalid;
  }
  protected priceError() {
    const c = this.form.controls.salePrice;
    return (c.touched || c.dirty) && this.form.hasError('salePriceBelowCost');
  }

  protected submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    const v = this.form.getRawValue();
    const input: ProductInput = {
      sku: v.sku.trim().toUpperCase(),
      name: v.name.trim(),
      category: v.category,
      supplierId: v.supplierId,
      unit: v.unit,
      costPrice: Number(v.costPrice),
      salePrice: Number(v.salePrice),
      stock: Number(v.stock),
      minStock: Number(v.minStock),
    };
    this.saving.set(true);
    this.store.saveProduct(this.id() ?? null, input).subscribe({
      next: (saved) => {
        this.toast.success(this.isEdit() ? `Produto "${saved.name}" atualizado` : `Produto "${saved.name}" cadastrado`);
        void this.router.navigateByUrl('/produtos');
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(errorMessage(e));
      },
    });
  }
}

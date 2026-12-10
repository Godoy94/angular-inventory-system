import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { errorMessage } from '../../core/api.service';
import { InventoryStore } from '../../core/inventory.store';
import { MOVEMENT_LABELS, MovementType } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { positiveNumber } from '../../core/validators';
import { PageHeader } from '../../shared/page-header';

@Component({
  selector: 'app-movement-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe, PageHeader],
  template: `
    <app-page-header title="Nova movimentação" subtitle="Registre uma entrada, saída ou ajuste de inventário." />

    <form class="card form form--narrow" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <fieldset class="segmented">
        <legend>Tipo de movimentação</legend>
        @for (t of types; track t.value) {
          <label [class.active]="form.controls.type.value === t.value">
            <input type="radio" formControlName="type" [value]="t.value" />
            {{ t.label }}
          </label>
        }
      </fieldset>

      <div class="field">
        <label for="productId">Produto</label>
        <select id="productId" class="input" formControlName="productId" [attr.aria-invalid]="invalid('productId')" aria-describedby="prod-err">
          <option value="">Selecione…</option>
          @for (p of store.products(); track p.id) {
            <option [value]="p.id">{{ p.name }} ({{ p.sku }})</option>
          }
        </select>
        <p id="prod-err" class="field__error" role="alert">
          @if (touched('productId') && form.controls.productId.hasError('required')) { Selecione um produto. }
        </p>
        @if (product(); as p) {
          <p class="hint">Saldo atual: <strong>{{ p.stock | number: '1.0-2' }} {{ p.unit }}</strong> · mínimo {{ p.minStock }} {{ p.unit }}</p>
        }
      </div>

      <div class="field">
        <label for="quantity">{{ type() === 'ajuste' ? 'Novo saldo contado' : 'Quantidade' }}</label>
        <input id="quantity" type="number" step="any" min="0" class="input" formControlName="quantity" [attr.aria-invalid]="invalid('quantity') || exceeds()" aria-describedby="qty-err" />
        <p id="qty-err" class="field__error" role="alert">
          @if (touched('quantity') && form.controls.quantity.hasError('required')) { Informe a quantidade. }
          @else if (touched('quantity') && form.controls.quantity.hasError('positive')) { A quantidade deve ser maior que zero. }
          @else if (exceeds()) { Saída maior que o saldo disponível. }
        </p>
        @if (preview() !== null) {
          <p class="hint">Saldo após a movimentação: <strong>{{ preview() | number: '1.0-2' }} {{ product()?.unit }}</strong></p>
        }
      </div>

      <div class="field">
        <label for="reason">Motivo</label>
        <input id="reason" class="input" formControlName="reason" placeholder="Ex.: Compra NF 1234, venda balcão, avaria…" [attr.aria-invalid]="invalid('reason')" aria-describedby="reason-err" />
        <p id="reason-err" class="field__error" role="alert">
          @if (touched('reason') && form.controls.reason.invalid) { Informe o motivo (mínimo de 3 caracteres). }
        </p>
      </div>

      <div class="form-actions">
        <a routerLink="/movimentacoes" class="btn btn--ghost">Cancelar</a>
        <button type="submit" class="btn btn--primary" [disabled]="saving()">{{ saving() ? 'Registrando…' : 'Registrar movimentação' }}</button>
      </div>
    </form>
  `,
})
export class MovementFormPage {
  /** Query params ?produto=<id>&tipo=<tipo> (via withComponentInputBinding). */
  readonly produto = input<string | undefined>();
  readonly tipo = input<string | undefined>();

  protected readonly store = inject(InventoryStore);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly saving = signal(false);
  protected readonly types = (Object.keys(MOVEMENT_LABELS) as MovementType[]).map((value) => ({ value, label: MOVEMENT_LABELS[value] }));

  protected readonly form = this.fb.group({
    type: this.fb.control<MovementType>('entrada'),
    productId: this.fb.control('', Validators.required),
    quantity: this.fb.control<number | null>(null, [Validators.required, positiveNumber(false)]),
    reason: this.fb.control('', [Validators.required, Validators.minLength(3)]),
  });

  private readonly values = toSignal(this.form.valueChanges.pipe(startWith(this.form.getRawValue())), { initialValue: this.form.getRawValue() });
  protected readonly type = computed(() => this.values().type ?? 'entrada');
  protected readonly product = computed(() => this.store.productById(this.values().productId));

  protected readonly preview = computed<number | null>(() => {
    const p = this.product();
    const q = this.values().quantity;
    if (!p || q === null || q === undefined || Number.isNaN(Number(q))) return null;
    const n = Number(q);
    switch (this.type()) {
      case 'entrada': return p.stock + n;
      case 'saida': return p.stock - n;
      default: return n;
    }
  });
  protected readonly exceeds = computed(() => this.type() === 'saida' && (this.preview() ?? 0) < 0);

  constructor() {
    effect(() => {
      const id = this.produto();
      const tipo = this.tipo();
      untracked(() => {
        if (id) this.form.controls.productId.setValue(id);
        if (tipo === 'entrada' || tipo === 'saida' || tipo === 'ajuste') this.form.controls.type.setValue(tipo);
      });
    });
  }

  protected touched(name: keyof typeof this.form.controls) {
    const c = this.form.controls[name];
    return c.touched || c.dirty;
  }
  protected invalid(name: keyof typeof this.form.controls) {
    const c = this.form.controls[name];
    return this.touched(name) && c.invalid;
  }

  protected submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.exceeds() || this.saving()) return;
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.store.registerMovement({ productId: v.productId, type: v.type, quantity: Number(v.quantity), reason: v.reason.trim() }).subscribe({
      next: ({ product }) => {
        this.toast.success(`Movimentação registrada. Saldo de "${product.name}": ${product.stock} ${product.unit}`);
        void this.router.navigateByUrl('/movimentacoes');
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(errorMessage(e));
      },
    });
  }
}

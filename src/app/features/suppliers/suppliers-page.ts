import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../core/api.service';
import { InventoryStore } from '../../core/inventory.store';
import { Supplier, SupplierInput } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { cnpjValidator } from '../../core/validators';
import { PageHeader } from '../../shared/page-header';
import { Modal } from '../../shared/modal';
import { Paginator } from '../../shared/paginator';
import { SortButton } from '../../shared/sort-button';
import { TableState } from '../../shared/table-state';

@Component({
  selector: 'app-suppliers-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Modal, PageHeader, Paginator, SortButton],
  template: `
    <app-page-header title="Fornecedores" subtitle="Quem abastece o estoque e quantos produtos cada um fornece.">
      <button type="button" class="btn btn--primary" (click)="openForm(null)">+ Novo fornecedor</button>
    </app-page-header>

    <section class="card">
      <div class="toolbar">
        <label class="sr-only" for="s-search">Buscar fornecedores</label>
        <input id="s-search" type="search" class="input grow" placeholder="Buscar por nome, CNPJ ou cidade" [value]="table.search()" (input)="table.setSearch($any($event.target).value)" />
      </div>

      @if (store.loading() && !store.loaded()) {
        <div class="state" role="status"><span class="spinner" aria-hidden="true"></span> Carregando fornecedores…</div>
      } @else {
        <div class="table-wrap">
          <table class="table">
            <caption class="sr-only">Lista de fornecedores</caption>
            <thead>
              <tr>
                <th scope="col" [attr.aria-sort]="table.ariaSort('name')"><app-sort-button label="Fornecedor" key="name" [table]="table" /></th>
                <th scope="col">CNPJ</th>
                <th scope="col">Contato</th>
                <th scope="col" [attr.aria-sort]="table.ariaSort('city')"><app-sort-button label="Cidade" key="city" [table]="table" /></th>
                <th scope="col" class="num" [attr.aria-sort]="table.ariaSort('products')"><app-sort-button label="Produtos" key="products" [table]="table" /></th>
                <th scope="col" class="actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (s of table.rows(); track s.id) {
                <tr>
                  <td data-label="Fornecedor"><strong>{{ s.name }}</strong><small class="block muted">{{ s.email }}</small></td>
                  <td data-label="CNPJ">{{ s.cnpj }}</td>
                  <td data-label="Contato">{{ s.contact }}<small class="block muted">{{ s.phone }}</small></td>
                  <td data-label="Cidade">{{ s.city }}</td>
                  <td data-label="Produtos" class="num">{{ productCount().get(s.id) ?? 0 }}</td>
                  <td class="actions">
                    <button type="button" class="btn btn--ghost btn--sm" [attr.aria-label]="'Editar ' + s.name" (click)="openForm(s)">Editar</button>
                    <button type="button" class="btn btn--ghost btn--sm btn--danger-text" [attr.aria-label]="'Excluir ' + s.name" (click)="pendingDelete.set(s)">Excluir</button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="empty">Nenhum fornecedor encontrado.</td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-paginator [table]="table" />
      }
    </section>

    @if (formOpen()) {
      <app-modal labelledBy="sup-title" [wide]="true" (closed)="closeForm()">
        <form class="modal__body" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <h2 id="sup-title">{{ editing() ? 'Editar fornecedor' : 'Novo fornecedor' }}</h2>
          <div class="form-grid">
            <div class="field field--wide">
              <label for="s-name">Razão social</label>
              <input id="s-name" class="input" formControlName="name" [attr.aria-invalid]="invalid('name')" />
              <p class="field__error" role="alert">@if (touched('name') && form.controls.name.invalid) { Informe o nome do fornecedor. }</p>
            </div>
            <div class="field">
              <label for="s-cnpj">CNPJ</label>
              <input id="s-cnpj" class="input" formControlName="cnpj" placeholder="00.000.000/0000-00" [attr.aria-invalid]="invalid('cnpj')" />
              <p class="field__error" role="alert">
                @if (touched('cnpj')) {
                  @if (form.controls.cnpj.hasError('required')) { Informe o CNPJ. }
                  @else if (form.controls.cnpj.hasError('cnpj')) { CNPJ inválido. }
                }
              </p>
            </div>
            <div class="field">
              <label for="s-contact">Contato</label>
              <input id="s-contact" class="input" formControlName="contact" />
            </div>
            <div class="field">
              <label for="s-email">E-mail</label>
              <input id="s-email" type="email" class="input" formControlName="email" [attr.aria-invalid]="invalid('email')" />
              <p class="field__error" role="alert">@if (touched('email') && form.controls.email.invalid) { Informe um e-mail válido. }</p>
            </div>
            <div class="field">
              <label for="s-phone">Telefone</label>
              <input id="s-phone" class="input" formControlName="phone" placeholder="(00) 00000-0000" />
            </div>
            <div class="field">
              <label for="s-city">Cidade</label>
              <input id="s-city" class="input" formControlName="city" />
            </div>
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" (click)="closeForm()">Cancelar</button>
            <button type="submit" class="btn btn--primary" [disabled]="saving()">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
          </div>
        </form>
      </app-modal>
    }

    @if (pendingDelete(); as target) {
      <app-modal labelledBy="sdel-title" [alert]="true" (closed)="pendingDelete.set(null)">
        <div class="modal__body">
          <h2 id="sdel-title">Excluir fornecedor</h2>
          <p>Deseja excluir <strong>{{ target.name }}</strong>? Fornecedores com produtos vinculados não podem ser excluídos.</p>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" (click)="pendingDelete.set(null)">Cancelar</button>
            <button type="button" class="btn btn--danger" (click)="confirmDelete(target)">Excluir</button>
          </div>
        </div>
      </app-modal>
    }
  `,
})
export class SuppliersPage {
  protected readonly store = inject(InventoryStore);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Supplier | null>(null);
  protected readonly saving = signal(false);
  protected readonly pendingDelete = signal<Supplier | null>(null);

  protected readonly productCount = computed(() => {
    const map = new Map<string, number>();
    for (const p of this.store.products()) map.set(p.supplierId, (map.get(p.supplierId) ?? 0) + 1);
    return map;
  });

  protected readonly table = new TableState<Supplier>({
    items: this.store.suppliers,
    searchText: (s) => `${s.name} ${s.cnpj} ${s.city} ${s.contact}`,
    sorters: {
      name: (s) => s.name,
      city: (s) => s.city,
      products: (s) => this.productCount().get(s.id) ?? 0,
    },
    pageSize: 10,
    defaultSort: { key: 'name', dir: 'asc' },
  });

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    cnpj: ['', [Validators.required, cnpjValidator()]],
    contact: [''],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    city: [''],
  });

  protected touched(name: keyof typeof this.form.controls) {
    const c = this.form.controls[name];
    return c.touched || c.dirty;
  }
  protected invalid(name: keyof typeof this.form.controls) {
    return this.touched(name) && this.form.controls[name].invalid;
  }

  protected openForm(supplier: Supplier | null) {
    this.editing.set(supplier);
    this.form.reset({
      name: supplier?.name ?? '',
      cnpj: supplier?.cnpj ?? '',
      contact: supplier?.contact ?? '',
      email: supplier?.email ?? '',
      phone: supplier?.phone ?? '',
      city: supplier?.city ?? '',
    });
    this.formOpen.set(true);
  }

  protected closeForm() {
    this.formOpen.set(false);
    this.saving.set(false);
  }

  protected submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    const input: SupplierInput = this.form.getRawValue();
    this.saving.set(true);
    const editing = this.editing();
    this.store.saveSupplier(editing?.id ?? null, input).subscribe({
      next: (saved) => {
        this.toast.success(editing ? `Fornecedor "${saved.name}" atualizado` : `Fornecedor "${saved.name}" cadastrado`);
        this.closeForm();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(errorMessage(e));
      },
    });
  }

  protected confirmDelete(supplier: Supplier) {
    this.store.deleteSupplier(supplier.id).subscribe({
      next: () => {
        this.toast.success(`Fornecedor "${supplier.name}" excluído`);
        this.pendingDelete.set(null);
      },
      error: (e) => {
        this.toast.error(errorMessage(e));
        this.pendingDelete.set(null);
      },
    });
  }
}

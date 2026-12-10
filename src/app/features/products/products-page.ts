import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InventoryStore } from '../../core/inventory.store';
import { CATEGORIES, Product } from '../../core/models';
import { errorMessage } from '../../core/api.service';
import { marginPercent, stockStatus } from '../../core/stock';
import { ToastService } from '../../core/toast.service';
import { Modal } from '../../shared/modal';
import { Paginator } from '../../shared/paginator';
import { PageHeader } from '../../shared/page-header';
import { SortButton } from '../../shared/sort-button';
import { StockBadge } from '../../shared/status-badge';
import { TableState } from '../../shared/table-state';

@Component({
  selector: 'app-products-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DecimalPipe, RouterLink, Modal, Paginator, PageHeader, SortButton, StockBadge],
  template: `
    <app-page-header title="Produtos" subtitle="Cadastro, preços, margem e níveis de estoque.">
      <a routerLink="/produtos/novo" class="btn btn--primary">+ Novo produto</a>
    </app-page-header>

    <section class="card">
      <div class="toolbar">
        <label class="sr-only" for="search">Buscar produtos</label>
        <input id="search" type="search" class="input grow" placeholder="Buscar por nome, SKU ou fornecedor" [value]="table.search()" (input)="table.setSearch($any($event.target).value)" />
        <label class="sr-only" for="f-cat">Categoria</label>
        <select id="f-cat" class="input" [value]="category()" (change)="category.set($any($event.target).value); table.resetPage()">
          <option value="">Todas as categorias</option>
          @for (c of categories; track c) {
            <option [value]="c">{{ c }}</option>
          }
        </select>
        <label class="sr-only" for="f-sup">Fornecedor</label>
        <select id="f-sup" class="input" [value]="supplier()" (change)="supplier.set($any($event.target).value); table.resetPage()">
          <option value="">Todos os fornecedores</option>
          @for (s of store.suppliers(); track s.id) {
            <option [value]="s.id">{{ s.name }}</option>
          }
        </select>
        <label class="sr-only" for="f-status">Situação do estoque</label>
        <select id="f-status" class="input" [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value); table.resetPage()">
          <option value="">Todas as situações</option>
          <option value="baixo">Abaixo do mínimo</option>
          <option value="ruptura">Ruptura</option>
          <option value="ok">Normal</option>
        </select>
      </div>

      @if (store.loading() && !store.loaded()) {
        <div class="state" role="status"><span class="spinner" aria-hidden="true"></span> Carregando produtos…</div>
      } @else {
        <div class="table-wrap">
          <table class="table">
            <caption class="sr-only">Lista de produtos</caption>
            <thead>
              <tr>
                <th scope="col" [attr.aria-sort]="table.ariaSort('name')"><app-sort-button label="Produto" key="name" [table]="table" /></th>
                <th scope="col" [attr.aria-sort]="table.ariaSort('category')"><app-sort-button label="Categoria" key="category" [table]="table" /></th>
                <th scope="col" class="num" [attr.aria-sort]="table.ariaSort('cost')"><app-sort-button label="Custo" key="cost" [table]="table" /></th>
                <th scope="col" class="num" [attr.aria-sort]="table.ariaSort('sale')"><app-sort-button label="Venda" key="sale" [table]="table" /></th>
                <th scope="col" class="num" [attr.aria-sort]="table.ariaSort('margin')"><app-sort-button label="Margem" key="margin" [table]="table" /></th>
                <th scope="col" class="num" [attr.aria-sort]="table.ariaSort('stock')"><app-sort-button label="Estoque" key="stock" [table]="table" /></th>
                <th scope="col">Situação</th>
                <th scope="col" class="actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (p of table.rows(); track p.id) {
                <tr [class.row-alert]="statusOf(p) !== 'ok'">
                  <td data-label="Produto">
                    <strong>{{ p.name }}</strong>
                    <small class="block muted">{{ p.sku }} · {{ supplierName(p.supplierId) }}</small>
                  </td>
                  <td data-label="Categoria">{{ p.category }}</td>
                  <td data-label="Custo" class="num">{{ p.costPrice | currency: 'BRL' }}</td>
                  <td data-label="Venda" class="num">{{ p.salePrice | currency: 'BRL' }}</td>
                  <td data-label="Margem" class="num">{{ margin(p) | number: '1.1-1' }}%</td>
                  <td data-label="Estoque" class="num">
                    <strong>{{ p.stock | number: '1.0-2' }}</strong> <small class="muted">/ mín. {{ p.minStock }} {{ p.unit }}</small>
                  </td>
                  <td data-label="Situação"><app-stock-badge [product]="p" /></td>
                  <td class="actions">
                    <a class="btn btn--ghost btn--sm" [routerLink]="['/movimentacoes/nova']" [queryParams]="{ produto: p.id }" [attr.aria-label]="'Movimentar ' + p.name">Movimentar</a>
                    <a class="btn btn--ghost btn--sm" [routerLink]="['/produtos', p.id, 'editar']" [attr.aria-label]="'Editar ' + p.name">Editar</a>
                    <button type="button" class="btn btn--ghost btn--sm btn--danger-text" [attr.aria-label]="'Excluir ' + p.name" (click)="pendingDelete.set(p)">Excluir</button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="8" class="empty">Nenhum produto encontrado com os filtros atuais.</td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-paginator [table]="table" />
      }
    </section>

    @if (pendingDelete(); as target) {
      <app-modal labelledBy="del-title" [alert]="true" (closed)="pendingDelete.set(null)">
        <div class="modal__body">
          <h2 id="del-title">Excluir produto</h2>
          <p>Tem certeza que deseja excluir <strong>{{ target.name }}</strong>? O histórico de movimentações será mantido.</p>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" (click)="pendingDelete.set(null)">Cancelar</button>
            <button type="button" class="btn btn--danger" (click)="confirmDelete(target)">Excluir</button>
          </div>
        </div>
      </app-modal>
    }
  `,
})
export class ProductsPage {
  protected readonly store = inject(InventoryStore);
  private readonly toast = inject(ToastService);

  /** Vem de ?status=baixo (link do dashboard) via withComponentInputBinding. */
  readonly status = input<string>('');

  protected readonly categories = CATEGORIES;
  protected readonly category = signal('');
  protected readonly supplier = signal('');
  protected readonly statusFilter = signal('');
  protected readonly pendingDelete = signal<Product | null>(null);

  protected readonly table = new TableState<Product>({
    items: this.store.products,
    searchText: (p) => `${p.name} ${p.sku} ${this.supplierName(p.supplierId)}`,
    sorters: {
      name: (p) => p.name,
      category: (p) => p.category,
      cost: (p) => p.costPrice,
      sale: (p) => p.salePrice,
      margin: (p) => marginPercent(p.costPrice, p.salePrice),
      stock: (p) => p.stock,
    },
    predicate: computed(() => {
      const category = this.category();
      const supplier = this.supplier();
      const status = this.statusFilter();
      return (p: Product) =>
        (!category || p.category === category) &&
        (!supplier || p.supplierId === supplier) &&
        (!status || (status === 'baixo' ? stockStatus(p) !== 'ok' : stockStatus(p) === status));
    }),
    pageSize: 10,
    defaultSort: { key: 'name', dir: 'asc' },
  });

  constructor() {
    effect(() => {
      const param = this.status();
      if (param) untracked(() => this.statusFilter.set(param));
    });
  }

  protected statusOf(p: Product) {
    return stockStatus(p);
  }
  protected margin(p: Product) {
    return marginPercent(p.costPrice, p.salePrice);
  }
  protected supplierName(id: string) {
    return this.store.supplierMap().get(id)?.name ?? '—';
  }

  protected confirmDelete(product: Product) {
    this.store.deleteProduct(product.id).subscribe({
      next: () => {
        this.toast.success(`Produto "${product.name}" excluído`);
        this.pendingDelete.set(null);
      },
      error: (e) => {
        this.toast.error(errorMessage(e));
        this.pendingDelete.set(null);
      },
    });
  }
}

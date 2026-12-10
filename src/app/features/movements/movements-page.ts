import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InventoryStore } from '../../core/inventory.store';
import { MOVEMENT_LABELS, MovementType, StockMovement } from '../../core/models';
import { PageHeader } from '../../shared/page-header';
import { Paginator } from '../../shared/paginator';
import { SortButton } from '../../shared/sort-button';
import { TableState } from '../../shared/table-state';

@Component({
  selector: 'app-movements-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, RouterLink, PageHeader, Paginator, SortButton],
  template: `
    <app-page-header title="Movimentações" subtitle="Histórico de entradas, saídas e ajustes de estoque.">
      <a routerLink="/movimentacoes/nova" class="btn btn--primary">+ Nova movimentação</a>
    </app-page-header>

    <section class="card">
      <div class="toolbar">
        <label class="sr-only" for="m-search">Buscar movimentações</label>
        <input id="m-search" type="search" class="input grow" placeholder="Buscar por produto, SKU ou motivo" [value]="table.search()" (input)="table.setSearch($any($event.target).value)" />
        <label class="sr-only" for="m-type">Tipo</label>
        <select id="m-type" class="input" [value]="type()" (change)="type.set($any($event.target).value); table.resetPage()">
          <option value="">Todos os tipos</option>
          @for (t of types; track t.value) {
            <option [value]="t.value">{{ t.label }}</option>
          }
        </select>
      </div>

      @if (store.loading() && !store.loaded()) {
        <div class="state" role="status"><span class="spinner" aria-hidden="true"></span> Carregando movimentações…</div>
      } @else {
        <div class="table-wrap">
          <table class="table">
            <caption class="sr-only">Histórico de movimentações</caption>
            <thead>
              <tr>
                <th scope="col" [attr.aria-sort]="table.ariaSort('date')"><app-sort-button label="Data" key="date" [table]="table" /></th>
                <th scope="col" [attr.aria-sort]="table.ariaSort('product')"><app-sort-button label="Produto" key="product" [table]="table" /></th>
                <th scope="col" [attr.aria-sort]="table.ariaSort('type')"><app-sort-button label="Tipo" key="type" [table]="table" /></th>
                <th scope="col" class="num" [attr.aria-sort]="table.ariaSort('delta')"><app-sort-button label="Variação" key="delta" [table]="table" /></th>
                <th scope="col" class="num">Saldo</th>
                <th scope="col">Motivo</th>
              </tr>
            </thead>
            <tbody>
              @for (m of table.rows(); track m.id) {
                <tr>
                  <td data-label="Data"><time [attr.datetime]="m.createdAt">{{ m.createdAt | date: 'dd/MM/yyyy HH:mm' }}</time></td>
                  <td data-label="Produto"><strong>{{ m.productName }}</strong><small class="block muted">{{ m.productSku }}</small></td>
                  <td data-label="Tipo"><span class="badge" [class]="'badge--' + m.type">{{ label(m.type) }}</span></td>
                  <td data-label="Variação" class="num" [class.neg]="m.delta < 0" [class.pos]="m.delta > 0">{{ m.delta > 0 ? '+' : '' }}{{ m.delta | number: '1.0-2' }}</td>
                  <td data-label="Saldo" class="num">{{ m.balanceAfter | number: '1.0-2' }}</td>
                  <td data-label="Motivo">{{ m.reason }}</td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="empty">Nenhuma movimentação encontrada.</td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-paginator [table]="table" />
      }
    </section>
  `,
})
export class MovementsPage {
  protected readonly store = inject(InventoryStore);
  protected readonly type = signal('');
  protected readonly types = (Object.keys(MOVEMENT_LABELS) as MovementType[]).map((value) => ({ value, label: MOVEMENT_LABELS[value] }));

  protected readonly table = new TableState<StockMovement>({
    items: this.store.movements,
    searchText: (m) => `${m.productName} ${m.productSku} ${m.reason}`,
    sorters: {
      date: (m) => m.createdAt,
      product: (m) => m.productName,
      type: (m) => m.type,
      delta: (m) => m.delta,
    },
    predicate: computed(() => {
      const type = this.type();
      return (m: StockMovement) => !type || m.type === type;
    }),
    pageSize: 10,
    defaultSort: { key: 'date', dir: 'desc' },
  });

  protected label(type: MovementType) {
    return MOVEMENT_LABELS[type];
  }
}

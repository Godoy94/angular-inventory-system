import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TableState } from './table-state';

@Component({
  selector: 'app-paginator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="pagination" aria-label="Paginação">
      <p class="pagination__info" aria-live="polite">{{ table().from() }}–{{ table().to() }} de {{ table().total() }} registros</p>
      <div class="pagination__controls">
        <label class="sr-only" [for]="id">Itens por página</label>
        <select [id]="id" class="input input--sm" [value]="table().pageSize()" (change)="table().setPageSize(+$any($event.target).value)">
          @for (size of sizes; track size) {
            <option [value]="size">{{ size }} / página</option>
          }
        </select>
        <button type="button" class="btn btn--ghost" [disabled]="table().page() <= 1" (click)="table().setPage(table().page() - 1)">Anterior</button>
        <span>Página {{ table().page() }} de {{ table().totalPages() }}</span>
        <button type="button" class="btn btn--ghost" [disabled]="table().page() >= table().totalPages()" (click)="table().setPage(table().page() + 1)">Próxima</button>
      </div>
    </nav>
  `,
})
export class Paginator {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly table = input.required<TableState<any>>();
  protected readonly sizes = [5, 10, 20];
  protected readonly id = `page-size-${Math.random().toString(36).slice(2, 7)}`;
}

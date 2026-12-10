import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TableState } from './table-state';

@Component({
  selector: 'app-sort-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="sort-btn" (click)="table().toggleSort(key())">
      {{ label() }}
      <span class="sort-icon" [class.active]="table().sortKey() === key()" aria-hidden="true">
        {{ table().sortKey() === key() ? (table().sortDir() === 'asc' ? '▲' : '▼') : '↕' }}
      </span>
    </button>
  `,
})
export class SortButton {
  readonly label = input.required<string>();
  readonly key = input.required<string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly table = input.required<TableState<any>>();
}

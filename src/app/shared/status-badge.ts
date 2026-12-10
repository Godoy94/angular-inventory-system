import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Product } from '../core/models';
import { STATUS_LABELS, stockStatus } from '../core/stock';

@Component({
  selector: 'app-stock-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="'badge--' + status()">{{ label() }}</span>`,
})
export class StockBadge {
  readonly product = input.required<Pick<Product, 'stock' | 'minStock'>>();
  protected readonly status = computed(() => stockStatus(this.product()));
  protected readonly label = computed(() => STATUS_LABELS[this.status()]);
}

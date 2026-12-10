import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InventoryStore } from '../../core/inventory.store';
import { StockBadge } from '../../shared/status-badge';
import { BarChart, ChartSeries } from '../../shared/bar-chart';
import { PageHeader } from '../../shared/page-header';

@Component({
  selector: 'app-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DatePipe, DecimalPipe, RouterLink, BarChart, PageHeader, StockBadge],
  template: `
    <app-page-header title="Dashboard" subtitle="Visão geral do estoque e das movimentações recentes." />

    @if (store.loading() && !store.loaded()) {
      <div class="state" role="status"><span class="spinner" aria-hidden="true"></span> Carregando dados…</div>
    } @else if (store.loaded()) {
      <section class="kpi-grid" aria-label="Indicadores">
        <article class="kpi">
          <h2>Valor em estoque</h2>
          <p class="kpi__value">{{ store.stockValue() | currency: 'BRL' }}</p>
          <small>A preço de custo</small>
        </article>
        <article class="kpi">
          <h2>Valor de venda potencial</h2>
          <p class="kpi__value">{{ store.saleValue() | currency: 'BRL' }}</p>
          <small>Lucro bruto: {{ store.potentialProfit() | currency: 'BRL' }}</small>
        </article>
        <article class="kpi" [class.kpi--alert]="store.lowStock().length > 0">
          <h2>Abaixo do mínimo</h2>
          <p class="kpi__value">{{ store.lowStock().length }}</p>
          <small>{{ store.outOfStock() }} em ruptura</small>
        </article>
        <article class="kpi">
          <h2>Produtos cadastrados</h2>
          <p class="kpi__value">{{ store.products().length }}</p>
          <small>{{ store.suppliers().length }} fornecedores</small>
        </article>
      </section>

      <section class="grid-2">
        <article class="card" aria-labelledby="flow-title">
          <h2 id="flow-title">Entradas e saídas (14 dias)</h2>
          <app-bar-chart [labels]="flowLabels()" [series]="flowSeries()" ariaLabel="Gráfico de entradas e saídas de estoque nos últimos 14 dias" />
        </article>

        <article class="card" aria-labelledby="cat-title">
          <h2 id="cat-title">Valor em estoque por categoria</h2>
          <ul class="hbars">
            @for (c of store.categorySummary(); track c.category) {
              <li>
                <div class="hbars__label">
                  <span>{{ c.category }}</span>
                  <span class="muted">{{ c.value | currency: 'BRL' : 'symbol' : '1.0-0' }}</span>
                </div>
                <div class="hbars__track"><div class="hbars__fill" [style.width.%]="(c.value / maxCategory()) * 100"></div></div>
              </li>
            }
          </ul>
        </article>
      </section>

      <section class="grid-2">
        <article class="card" aria-labelledby="top-title">
          <h2 id="top-title">Produtos mais vendidos (30 dias)</h2>
          <ol class="ranking">
            @for (t of store.topProducts(); track t.product.id; let i = $index) {
              <li>
                <span class="ranking__pos">{{ i + 1 }}</span>
                <div class="ranking__main">
                  <strong>{{ t.product.name }}</strong>
                  <small>{{ t.sold | number: '1.0-2' }} {{ t.product.unit }} vendidos</small>
                </div>
                <span class="ranking__value">{{ t.revenue | currency: 'BRL' }}</span>
              </li>
            } @empty {
              <li class="muted">Sem vendas no período.</li>
            }
          </ol>
        </article>

        <article class="card" aria-labelledby="alert-title">
          <div class="card__head">
            <h2 id="alert-title">Reposição necessária</h2>
            <a routerLink="/produtos" [queryParams]="{ status: 'baixo' }">Ver todos</a>
          </div>
          <ul class="alerts">
            @for (p of store.lowStock().slice(0, 6); track p.id) {
              <li>
                <div>
                  <strong>{{ p.name }}</strong>
                  <small>{{ p.stock }} / mín. {{ p.minStock }} {{ p.unit }} · {{ p.sku }}</small>
                </div>
                <app-stock-badge [product]="p" />
                <a class="btn btn--ghost btn--sm" routerLink="/movimentacoes/nova" [queryParams]="{ produto: p.id, tipo: 'entrada' }">Repor</a>
              </li>
            } @empty {
              <li class="muted">Nenhum produto abaixo do mínimo. 🎉</li>
            }
          </ul>
        </article>
      </section>

      <section class="card" aria-labelledby="recent-title">
        <h2 id="recent-title">Últimas movimentações</h2>
        <ul class="recent">
          @for (m of recent(); track m.id) {
            <li>
              <span class="badge" [class]="'badge--' + m.type">{{ m.type }}</span>
              <span class="recent__name">{{ m.productName }}</span>
              <span class="muted">{{ m.reason }}</span>
              <span class="recent__qty" [class.neg]="m.delta < 0">{{ m.delta > 0 ? '+' : '' }}{{ m.delta | number: '1.0-2' }}</span>
              <time class="muted" [attr.datetime]="m.createdAt">{{ m.createdAt | date: 'dd/MM HH:mm' }}</time>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class DashboardPage {
  protected readonly store = inject(InventoryStore);

  protected readonly flowLabels = computed(() => this.store.dailyFlow().map((d) => d.label));
  protected readonly flowSeries = computed<ChartSeries[]>(() => [
    { name: 'Entradas', color: '#16a34a', values: this.store.dailyFlow().map((d) => d.entrada) },
    { name: 'Saídas', color: '#f97316', values: this.store.dailyFlow().map((d) => d.saida) },
  ]);
  protected readonly maxCategory = computed(() => Math.max(1, ...this.store.categorySummary().map((c) => c.value)));
  protected readonly recent = computed(() => [...this.store.movements()].reverse().slice(0, 6));
}

import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, forkJoin, tap } from 'rxjs';
import { ApiService } from './api.service';
import { MovementInput, MovementResult, Product, ProductInput, StockMovement, Supplier, SupplierInput } from './models';
import { round2, stockStatus } from './stock';

const DAY = 86_400_000;

const localKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export interface CategorySummary {
  category: string;
  value: number;
  products: number;
}

export interface TopProduct {
  product: Product;
  sold: number;
  revenue: number;
}

export interface DayFlow {
  date: string;
  label: string;
  entrada: number;
  saida: number;
}

/** Estado global do estoque com Signals. A API é consumida via HttpClient. */
@Injectable({ providedIn: 'root' })
export class InventoryStore {
  private readonly api = inject(ApiService);

  readonly products = signal<Product[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  readonly movements = signal<StockMovement[]>([]);
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal<string | null>(null);

  readonly supplierMap = computed(() => new Map(this.suppliers().map((s) => [s.id, s])));

  readonly lowStock = computed(() =>
    this.products()
      .filter((p) => stockStatus(p) !== 'ok')
      .sort((a, b) => a.stock / Math.max(a.minStock, 1) - b.stock / Math.max(b.minStock, 1)),
  );

  readonly stockValue = computed(() => round2(this.products().reduce((sum, p) => sum + p.stock * p.costPrice, 0)));
  readonly saleValue = computed(() => round2(this.products().reduce((sum, p) => sum + p.stock * p.salePrice, 0)));
  readonly potentialProfit = computed(() => round2(this.saleValue() - this.stockValue()));
  readonly outOfStock = computed(() => this.products().filter((p) => p.stock <= 0).length);

  readonly categorySummary = computed<CategorySummary[]>(() => {
    const map = new Map<string, CategorySummary>();
    for (const p of this.products()) {
      const entry = map.get(p.category) ?? { category: p.category, value: 0, products: 0 };
      entry.value += p.stock * p.costPrice;
      entry.products += 1;
      map.set(p.category, entry);
    }
    return [...map.values()].map((e) => ({ ...e, value: round2(e.value) })).sort((a, b) => b.value - a.value);
  });

  /** Produtos mais vendidos (saídas) nos últimos 30 dias. */
  readonly topProducts = computed<TopProduct[]>(() => {
    const since = Date.now() - 30 * DAY;
    const sold = new Map<string, number>();
    for (const m of this.movements()) {
      if (m.type === 'saida' && new Date(m.createdAt).getTime() >= since) {
        sold.set(m.productId, (sold.get(m.productId) ?? 0) + m.quantity);
      }
    }
    return this.products()
      .filter((p) => sold.has(p.id))
      .map((product) => ({ product, sold: sold.get(product.id) ?? 0, revenue: round2((sold.get(product.id) ?? 0) * product.salePrice) }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  });

  /** Entradas e saídas (em unidades) por dia nos últimos 14 dias. */
  readonly dailyFlow = computed<DayFlow[]>(() => {
    const days: DayFlow[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today.getTime() - i * DAY);
      days.push({
        date: localKey(d),
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        entrada: 0,
        saida: 0,
      });
    }
    const index = new Map(days.map((d) => [d.date, d]));
    for (const m of this.movements()) {
      const day = index.get(localKey(new Date(m.createdAt)));
      if (!day) continue;
      if (m.delta > 0) day.entrada += m.delta;
      else if (m.delta < 0) day.saida += -m.delta;
    }
    return days;
  });

  load(force = false) {
    if ((this.loaded() && !force) || this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ products: this.api.products(), suppliers: this.api.suppliers(), movements: this.api.movements() }).subscribe({
      next: ({ products, suppliers, movements }) => {
        this.products.set(products);
        this.suppliers.set(suppliers);
        this.movements.set(movements);
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Não foi possível carregar os dados do estoque.');
        this.loading.set(false);
      },
    });
  }

  productById(id: string | null | undefined): Product | undefined {
    return this.products().find((p) => p.id === id);
  }

  saveProduct(id: string | null, input: ProductInput): Observable<Product> {
    const request = id ? this.api.updateProduct(id, input) : this.api.createProduct(input);
    return request.pipe(
      tap((saved) => {
        this.products.update((list) => (id ? list.map((p) => (p.id === id ? saved : p)) : [saved, ...list]));
        if (!id && saved.stock > 0) this.refreshMovements();
      }),
    );
  }

  deleteProduct(id: string): Observable<void> {
    return this.api.deleteProduct(id).pipe(tap(() => this.products.update((list) => list.filter((p) => p.id !== id))));
  }

  saveSupplier(id: string | null, input: SupplierInput): Observable<Supplier> {
    const request = id ? this.api.updateSupplier(id, input) : this.api.createSupplier(input);
    return request.pipe(
      tap((saved) => this.suppliers.update((list) => (id ? list.map((s) => (s.id === id ? saved : s)) : [...list, saved]))),
    );
  }

  deleteSupplier(id: string): Observable<void> {
    return this.api.deleteSupplier(id).pipe(tap(() => this.suppliers.update((list) => list.filter((s) => s.id !== id))));
  }

  registerMovement(input: MovementInput): Observable<MovementResult> {
    return this.api.registerMovement(input).pipe(
      tap(({ movement, product }) => {
        this.products.update((list) => list.map((p) => (p.id === product.id ? product : p)));
        this.movements.update((list) => [...list, movement]);
      }),
    );
  }

  private refreshMovements() {
    this.api.movements().subscribe((movements) => this.movements.set(movements));
  }
}

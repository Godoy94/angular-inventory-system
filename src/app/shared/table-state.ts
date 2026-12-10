import { Signal, computed, signal } from '@angular/core';

export type SortDir = 'asc' | 'desc';

export interface TableOptions<T> {
  items: Signal<T[]>;
  /** Texto pesquisável de cada linha. */
  searchText: (item: T) => string;
  /** Funções de ordenação por coluna. */
  sorters: Record<string, (item: T) => string | number>;
  /** Filtro adicional (por exemplo categoria ou status). */
  predicate?: Signal<(item: T) => boolean>;
  pageSize?: number;
  defaultSort?: { key: string; dir: SortDir };
}

const normalize = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Estado reativo de tabela: busca, filtro, ordenação e paginação com Signals. */
export class TableState<T> {
  readonly search = signal('');
  readonly sortKey = signal<string>('');
  readonly sortDir = signal<SortDir>('asc');
  readonly pageSize = signal(10);
  private readonly requestedPage = signal(1);

  readonly filtered = computed(() => {
    const term = normalize(this.search().trim());
    const predicate = this.options.predicate?.();
    return this.options.items().filter((item) => {
      if (predicate && !predicate(item)) return false;
      return !term || normalize(this.options.searchText(item)).includes(term);
    });
  });

  readonly sorted = computed(() => {
    const key = this.sortKey();
    const sorter = this.options.sorters[key];
    if (!sorter) return this.filtered();
    const factor = this.sortDir() === 'asc' ? 1 : -1;
    return [...this.filtered()].sort((a, b) => {
      const va = sorter(a);
      const vb = sorter(b);
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * factor;
      return String(va).localeCompare(String(vb), 'pt-BR', { numeric: true }) * factor;
    });
  });

  readonly total = computed(() => this.sorted().length);
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly page = computed(() => Math.min(Math.max(1, this.requestedPage()), this.totalPages()));
  readonly rows = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.sorted().slice(start, start + this.pageSize());
  });
  readonly from = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  constructor(private readonly options: TableOptions<T>) {
    if (options.pageSize) this.pageSize.set(options.pageSize);
    if (options.defaultSort) {
      this.sortKey.set(options.defaultSort.key);
      this.sortDir.set(options.defaultSort.dir);
    }
  }

  setSearch(value: string) {
    this.search.set(value);
    this.requestedPage.set(1);
  }

  /** Deve ser chamado quando um filtro externo muda. */
  resetPage() {
    this.requestedPage.set(1);
  }

  setPage(page: number) {
    this.requestedPage.set(page);
  }

  setPageSize(size: number) {
    this.pageSize.set(size);
    this.requestedPage.set(1);
  }

  toggleSort(key: string) {
    if (this.sortKey() === key) {
      this.sortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortKey.set(key);
      this.sortDir.set('asc');
    }
    this.requestedPage.set(1);
  }

  ariaSort(key: string): 'ascending' | 'descending' | 'none' {
    if (this.sortKey() !== key) return 'none';
    return this.sortDir() === 'asc' ? 'ascending' : 'descending';
  }
}

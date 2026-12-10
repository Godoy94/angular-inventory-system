import { signal } from '@angular/core';
import { TableState } from './table-state';

interface Row { name: string; qty: number; cat: string }

const rows: Row[] = Array.from({ length: 25 }, (_, i) => ({
  name: i === 3 ? 'Açúcar cristal' : `Item ${String(i + 1).padStart(2, '0')}`,
  qty: (i * 7) % 11,
  cat: i % 2 ? 'A' : 'B',
}));

function build(pageSize = 10) {
  const category = signal('');
  const table = new TableState<Row>({
    items: signal(rows),
    searchText: (r) => r.name,
    sorters: { name: (r) => r.name, qty: (r) => r.qty },
    predicate: signal((r: Row) => !category() || r.cat === category()),
    pageSize,
  });
  return { table, category };
}

describe('TableState', () => {
  it('paginates', () => {
    const { table } = build();
    expect(table.total()).toBe(25);
    expect(table.totalPages()).toBe(3);
    expect(table.rows()).toHaveLength(10);
    table.setPage(3);
    expect(table.rows()).toHaveLength(5);
    expect([table.from(), table.to()]).toEqual([21, 25]);
  });

  it('clamps the page when it is out of range', () => {
    const { table } = build();
    table.setPage(99);
    expect(table.page()).toBe(3);
    table.setPage(-4);
    expect(table.page()).toBe(1);
  });

  it('searches ignoring case and accents and returns to page 1', () => {
    const { table } = build();
    table.setPage(2);
    table.setSearch('ACUCAR');
    expect(table.page()).toBe(1);
    expect(table.rows().map((r) => r.name)).toEqual(['Açúcar cristal']);
  });

  it('sorts numerically and toggles direction', () => {
    const { table } = build(25);
    table.toggleSort('qty');
    const asc = table.rows().map((r) => r.qty);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    expect(table.ariaSort('qty')).toBe('ascending');
    table.toggleSort('qty');
    expect(table.rows()[0].qty).toBe(Math.max(...asc));
    expect(table.ariaSort('qty')).toBe('descending');
    expect(table.ariaSort('name')).toBe('none');
  });

  it('sorts text with natural pt-BR order', () => {
    const { table } = build(25);
    table.toggleSort('name');
    expect(table.rows()[0].name).toBe('Açúcar cristal');
  });

  it('applies the external predicate and reports empty results', () => {
    const { table, category } = build();
    category.set('A');
    expect(table.total()).toBe(12);
    table.setSearch('zzzz');
    expect(table.rows()).toEqual([]);
    expect([table.from(), table.to()]).toEqual([0, 0]);
  });

  it('changes page size', () => {
    const { table } = build();
    table.setPageSize(5);
    expect(table.totalPages()).toBe(5);
  });
});

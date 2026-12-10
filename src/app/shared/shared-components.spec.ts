import { TestBed } from '@angular/core/testing';
import { BarChart } from './bar-chart';
import { StockBadge } from './status-badge';

describe('StockBadge', () => {
  const render = (stock: number, minStock: number) => {
    const fixture = TestBed.createComponent(StockBadge);
    fixture.componentRef.setInput('product', { stock, minStock });
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.badge') as HTMLElement;
  };

  it('shows normal, low and out-of-stock states', () => {
    expect(render(50, 10).className).toContain('badge--ok');
    expect(render(10, 10).className).toContain('badge--baixo');
    expect(render(0, 10).className).toContain('badge--ruptura');
    expect(render(0, 10).textContent).toMatch(/ruptura/i);
  });
});

describe('BarChart', () => {
  it('renders one bar per value and a legend entry per series', () => {
    const fixture = TestBed.createComponent(BarChart);
    fixture.componentRef.setInput('labels', ['01/12', '02/12', '03/12']);
    fixture.componentRef.setInput('series', [
      { name: 'Entradas', color: '#0a0', values: [10, 0, 5] },
      { name: 'Saídas', color: '#f60', values: [3, 8, 0] },
    ]);
    fixture.componentRef.setInput('ariaLabel', 'Fluxo');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('svg')?.getAttribute('aria-label')).toBe('Fluxo');
    expect(el.querySelectorAll('rect').length).toBeGreaterThanOrEqual(4);
    expect(el.querySelectorAll('figcaption span')).toHaveLength(2);
    expect(el.textContent).toContain('01/12');
  });

  it('does not break with all-zero data', () => {
    const fixture = TestBed.createComponent(BarChart);
    fixture.componentRef.setInput('labels', ['a']);
    fixture.componentRef.setInput('series', [{ name: 'x', color: '#000', values: [0] }]);
    expect(() => fixture.detectChanges()).not.toThrow();
  });
});

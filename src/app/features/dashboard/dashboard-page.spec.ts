import { TestBed } from '@angular/core/testing';
import { InventoryStore } from '../../core/inventory.store';
import { provideTestApi } from '../../testing/test-providers';
import { q, qa } from '../../testing/dom';
import { DashboardPage } from './dashboard-page';

describe('DashboardPage', () => {
  it('shows a loading state and then the KPIs, chart and rankings', async () => {
    TestBed.configureTestingModule({ providers: provideTestApi() });
    const store = TestBed.inject(InventoryStore);
    const fixture = TestBed.createComponent(DashboardPage);
    store.load();
    fixture.detectChanges();
    expect(q(fixture, '[role=status]')?.textContent).toContain('Carregando');

    await vi.waitFor(() => expect(store.loaded()).toBe(true));
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent!;
    expect(qa(fixture, '.kpi')).toHaveLength(4);
    expect(text).toContain('Valor em estoque');
    expect(text).toMatch(/R\$\s?[\d.]+,\d{2}/);
    expect(q(fixture, 'app-bar-chart svg')).not.toBeNull();
    expect(qa(fixture, '.ranking li').length).toBeGreaterThan(0);
    expect(qa(fixture, '.alerts li').length).toBeGreaterThan(0);
    expect(q(fixture, '.kpi--alert')).not.toBeNull();
  });
});

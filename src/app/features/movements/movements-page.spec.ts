import { TestBed } from '@angular/core/testing';
import { InventoryStore } from '../../core/inventory.store';
import { provideTestApi } from '../../testing/test-providers';
import { q, qa, type } from '../../testing/dom';
import { MovementsPage } from './movements-page';

describe('MovementsPage', () => {
  it('lists history newest first and filters by type', async () => {
    TestBed.configureTestingModule({ providers: provideTestApi() });
    const store = TestBed.inject(InventoryStore);
    store.load();
    await vi.waitFor(() => expect(store.loaded()).toBe(true));
    const fixture = TestBed.createComponent(MovementsPage);
    fixture.detectChanges();

    const dates = qa(fixture, 'tbody time').map((t) => t.getAttribute('datetime')!);
    expect(dates).toEqual([...dates].sort().reverse());

    type(fixture, '#m-type', 'ajuste');
    fixture.detectChanges();
    const badges = qa(fixture, 'tbody .badge');
    expect(badges.length).toBeGreaterThan(0);
    expect(badges.every((b) => b.classList.contains('badge--ajuste'))).toBe(true);
    expect(q(fixture, '.pagination__info')).not.toBeNull();
  });
});

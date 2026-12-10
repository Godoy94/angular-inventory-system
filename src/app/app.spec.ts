import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { provideTestApi } from './testing/test-providers';

describe('App shell', () => {
  it('renders the navigation and the low-stock alert counter', async () => {
    TestBed.configureTestingModule({ providers: provideTestApi() });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const links = Array.from(el.querySelectorAll('nav a')).map((a) => a.textContent?.replace(/\s+/g, ' ').trim());
    expect(links.join('|')).toMatch(/Dashboard.*Produtos.*Movimentações.*Fornecedores/);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('.count--alert')).not.toBeNull();
    });
    expect(el.querySelector('.skip-link')).not.toBeNull();
  });

  it('toggles the mobile menu', () => {
    TestBed.configureTestingModule({ providers: provideTestApi() });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('.menu-btn')!.click();
    fixture.detectChanges();
    expect(el.querySelector('.sidebar')!.classList).toContain('open');
  });
});

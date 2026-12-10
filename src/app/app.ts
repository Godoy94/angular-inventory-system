import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { InventoryStore } from './core/inventory.store';
import { ToastService } from './core/toast.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a href="#conteudo" class="skip-link">Pular para o conteúdo</a>
    <div class="shell">
      <aside class="sidebar" [class.open]="menuOpen()" aria-label="Menu principal">
        <div class="brand">
          <span class="logo" aria-hidden="true">▦</span>
          <strong>Estoque Atacarejo</strong>
        </div>
        <nav>
          <ul>
            @for (link of links; track link.path) {
              <li>
                <a [routerLink]="link.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: link.path === '/' }" (click)="menuOpen.set(false)">
                  <span aria-hidden="true">{{ link.icon }}</span> {{ link.label }}
                  @if (link.alerts && store.lowStock().length > 0) {
                    <span class="count count--alert" [attr.aria-label]="store.lowStock().length + ' alertas'">{{ store.lowStock().length }}</span>
                  }
                </a>
              </li>
            }
          </ul>
        </nav>
        <p class="sidebar__foot">Dados simulados em memória.<br />Recarregue a página para reiniciar.</p>
      </aside>
      @if (menuOpen()) {
        <div class="scrim" (click)="menuOpen.set(false)" aria-hidden="true"></div>
      }
      <div class="main">
        <header class="topbar">
          <button type="button" class="btn btn--ghost menu-btn" aria-label="Abrir menu" [attr.aria-expanded]="menuOpen()" (click)="menuOpen.set(!menuOpen())">☰</button>
          <span class="topbar__title">Gestão de estoque de varejo</span>
          <a routerLink="/movimentacoes/nova" class="btn btn--primary">+ Movimentação</a>
        </header>
        <main id="conteudo" class="content" tabindex="-1">
          @if (store.error(); as error) {
            <div class="alert alert--error" role="alert">
              {{ error }} <button type="button" class="btn btn--ghost" (click)="store.load(true)">Tentar novamente</button>
            </div>
          }
          <router-outlet />
        </main>
      </div>
    </div>
    <div class="toast-region" role="region" aria-label="Notificações" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class]="'toast--' + toast.kind" [attr.role]="toast.kind === 'error' ? 'alert' : 'status'">
          <span>{{ toast.message }}</span>
          <button type="button" class="toast__close" aria-label="Fechar notificação" (click)="toasts.dismiss(toast.id)">×</button>
        </div>
      }
    </div>
  `,
})
export class App {
  protected readonly store = inject(InventoryStore);
  protected readonly toasts = inject(ToastService);
  protected readonly menuOpen = signal(false);

  protected readonly links = [
    { path: '/', label: 'Dashboard', icon: '◔', alerts: false },
    { path: '/produtos', label: 'Produtos', icon: '▤', alerts: true },
    { path: '/movimentacoes', label: 'Movimentações', icon: '⇄', alerts: false },
    { path: '/fornecedores', label: 'Fornecedores', icon: '☖', alerts: false },
  ];

  constructor() {
    this.store.load();
  }
}

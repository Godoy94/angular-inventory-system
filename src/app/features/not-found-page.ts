import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="state">
      <h1>Página não encontrada</h1>
      <p>O endereço acessado não existe.</p>
      <a routerLink="/" class="btn btn--primary">Voltar ao dashboard</a>
    </div>
  `,
})
export class NotFoundPage {}

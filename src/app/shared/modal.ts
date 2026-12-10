import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';

/** Diálogo modal acessível baseado no elemento nativo <dialog> (foco preso, Esc fecha). */
@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="modal" [class.modal--wide]="wide()" [attr.aria-labelledby]="labelledBy()" [attr.role]="alert() ? 'alertdialog' : 'dialog'" (cancel)="onCancel($event)">
      <ng-content />
    </dialog>
  `,
})
export class Modal {
  readonly labelledBy = input.required<string>();
  readonly wide = input(false);
  readonly alert = input(false);
  readonly closed = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    afterNextRender(() => {
      const el = this.dialog().nativeElement;
      if (typeof el.showModal === 'function') el.showModal();
      else el.setAttribute('open', '');
      // Clique no backdrop (alvo é o próprio <dialog>) fecha o modal.
      el.addEventListener('click', (event) => {
        if (event.target === el) this.closed.emit();
      });
    });
  }

  protected onCancel(event: Event) {
    event.preventDefault();
    this.closed.emit();
  }
}

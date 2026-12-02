import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  PLATFORM_ID,
  SimpleChanges,
  ViewChild,
  inject
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confirm-dialog.component.html'
})
export class ConfirmDialogComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() title = 'Confirmar acción';
  @Input() message = '';
  @Input() confirmLabel = 'Confirmar';
  @Input() cancelLabel = 'Cancelar';
  @Input() variant: 'danger' | 'primary' = 'danger';
  @Input() isProcessing = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  @ViewChild('cancelBtn') cancelBtn?: ElementRef<HTMLButtonElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private previouslyFocused: HTMLElement | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.isBrowser || !changes['isOpen']) return;

    if (this.isOpen) {
      this.previouslyFocused = document.activeElement as HTMLElement | null;
      // Enfocamos Cancelar por defecto para evitar confirmaciones accidentales con Enter
      setTimeout(() => this.cancelBtn?.nativeElement.focus(), 0);
    } else if (this.previouslyFocused) {
      const target = this.previouslyFocused;
      this.previouslyFocused = null;
      setTimeout(() => target.focus?.(), 0);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen && !this.isProcessing) {
      this.onCancel();
    }
  }

  onCancel(event?: Event): void {
    if (event) event.stopPropagation();
    if (this.isProcessing) return;
    this.cancelled.emit();
  }

  onConfirm(event?: Event): void {
    if (event) event.stopPropagation();
    if (this.isProcessing) return;
    this.confirmed.emit();
  }
}

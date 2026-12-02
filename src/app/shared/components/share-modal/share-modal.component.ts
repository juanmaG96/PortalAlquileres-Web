import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  PLATFORM_ID,
  SimpleChanges,
  ViewChild,
  inject
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-share-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './share-modal.component.html'
})
export class ShareModalComponent implements OnChanges, OnDestroy {
  @Input() isOpen = false;
  @Input() propertyTitle = '';
  @Input() shareText = '';
  @Input() shareUrl = '';

  @Output() closed = new EventEmitter<void>();

  @ViewChild('closeBtn') closeBtn?: ElementRef<HTMLButtonElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  copiedToast = false;
  private copyTimer: ReturnType<typeof setTimeout> | null = null;
  private previouslyFocused: HTMLElement | null = null;

  get whatsappShareUrl(): string {
    const fullText = this.shareUrl ? `${this.shareText}\n${this.shareUrl}` : this.shareText;
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(fullText)}`;
  }

  get facebookShareUrl(): string {
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.shareUrl)}`;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.isBrowser || !changes['isOpen']) return;

    if (this.isOpen) {
      this.previouslyFocused = document.activeElement as HTMLElement | null;
      setTimeout(() => this.closeBtn?.nativeElement.focus(), 0);
    } else {
      this.clearToastTimer();
      this.copiedToast = false;
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen) {
      this.close();
    }
  }

  close(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.clearToastTimer();
    this.copiedToast = false;
    this.closed.emit();

    if (this.isBrowser && this.previouslyFocused) {
      const target = this.previouslyFocused;
      this.previouslyFocused = null;
      setTimeout(() => target.focus?.(), 0);
    }
  }

  async copyLinkToClipboard(event: Event): Promise<void> {
    event.stopPropagation();
    if (!this.isBrowser || !this.shareUrl) return;

    try {
      await navigator.clipboard.writeText(this.shareUrl);
      this.copiedToast = true;
      this.clearToastTimer();
      this.copyTimer = setTimeout(() => {
        this.copiedToast = false;
      }, 3000);
    } catch (e) {
      console.error('Error al copiar enlace al portapapeles:', e);
    }
  }

  ngOnDestroy(): void {
    this.clearToastTimer();
  }

  private clearToastTimer(): void {
    if (this.copyTimer) {
      clearTimeout(this.copyTimer);
      this.copyTimer = null;
    }
  }
}

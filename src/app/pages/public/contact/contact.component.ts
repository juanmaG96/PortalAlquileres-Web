import { Component, OnDestroy, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TenantService } from '../../../core/services/tenant.service';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './contact.component.html'
})
export class ContactComponent implements OnInit, OnDestroy {
  public readonly tenantService = inject(TenantService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  get siteName(): string { return this.tenantService.tenant.siteName; }
  get apartmentLabel(): string { return this.tenantService.tenant.dialect.apartment; }
  get cityName(): string { return this.tenantService.tenant.city; }
  get supportsCommercial(): boolean { return this.tenantService.tenant.supportsCommercial; }

  public safeTallyUrl!: SafeResourceUrl;
  public whatsappUrl!: string;
  public contactEmail!: string;
  public mailtoUrl!: string;

  public iframeLoading = true;
  public emailCopied = false;
  private copyTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    const formId = this.tenantService.tenant.tallyFormId;
    const rawUrl = `https://tally.so/r/${formId}?transparentBackground=1`;
    this.safeTallyUrl = this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);

    const phone = this.tenantService.tenant.whatsappNumber.replace(/\D/g, '');
    this.whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(`Hola, quiero publicar mi inmueble en ${this.siteName}`)}`;

    this.contactEmail = this.tenantService.tenant.contactEmail;
    this.mailtoUrl = `mailto:${this.contactEmail}?subject=${encodeURIComponent(`Consulta desde ${this.siteName}`)}`;
  }

  onIframeLoad(): void {
    this.iframeLoading = false;
  }

  async copyEmail(): Promise<void> {
    if (!this.isBrowser || !this.contactEmail) return;
    try {
      await navigator.clipboard.writeText(this.contactEmail);
      this.emailCopied = true;
      if (this.copyTimer) clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => {
        this.emailCopied = false;
      }, 3000);
    } catch (e) {
      console.error('No se pudo copiar el correo:', e);
    }
  }

  ngOnDestroy(): void {
    if (this.copyTimer) {
      clearTimeout(this.copyTimer);
      this.copyTimer = null;
    }
  }
}

import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { TenantConfig, TENANT_CONFIGS } from '../config/tenant.config';

@Injectable({
  providedIn: 'root'
})
export class TenantService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);

  // We use a Signal to expose the current tenant config reactively
  public currentTenantConfig = signal<TenantConfig>(TENANT_CONFIGS['cdelu']);

  constructor() {
    this.detectTenant();
  }

  private detectTenant(): void {
    const hostname = isPlatformBrowser(this.platformId)
      ? window.location.hostname
      : (this.document?.location?.hostname ?? '');

    // Si incluye paysandu o localhost, asigna Paysandú
    if (hostname.includes('paysandu') || hostname.includes('localhost')) {
      this.currentTenantConfig.set(TENANT_CONFIGS['paysandu']);
    } else {
      // Default / cdelu
      this.currentTenantConfig.set(TENANT_CONFIGS['cdelu']);
    }
  }

  get tenant(): TenantConfig {
    return this.currentTenantConfig();
  }
}

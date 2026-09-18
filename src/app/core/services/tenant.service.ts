import { Injectable, signal } from '@angular/core';
import { TenantConfig, TENANT_CONFIGS } from '../config/tenant.config';

@Injectable({
  providedIn: 'root'
})
export class TenantService {
  // We use a Signal to expose the current tenant config reactively
  public currentTenantConfig = signal<TenantConfig>(TENANT_CONFIGS['cdelu']);

  constructor() {
    this.detectTenant();
  }

  private detectTenant() {
    const hostname = window.location.hostname;
    
    // Si incluye paysandu o localhost, asigna Paysandú
    if (hostname.includes('paysandu') || hostname.includes('localhost')) {
      this.currentTenantConfig.set(TENANT_CONFIGS['paysandu']);
    } else {
      // Default / cdelu
      this.currentTenantConfig.set(TENANT_CONFIGS['cdelu']);
    }
  }

  get tenant() {
    return this.currentTenantConfig();
  }
}

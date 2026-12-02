import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TenantService } from '../../../core/services/tenant.service';

@Component({
  selector: 'app-legales',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './legales.component.html'
})
export class LegalesComponent {
  public readonly tenantService = inject(TenantService);

  get siteName(): string { return this.tenantService.tenant.siteName; }
  get cityName(): string { return this.tenantService.tenant.city; }
  get provinceName(): string { return this.tenantService.tenant.province; }
  get country(): string { return this.tenantService.tenant.country; }
  get contactEmail(): string { return this.tenantService.tenant.contactEmail; }
  get supportsCommercial(): boolean { return this.tenantService.tenant.supportsCommercial; }
  get mailtoUrl(): string {
    return `mailto:${this.contactEmail}?subject=${encodeURIComponent(`Consulta legal / privacidad - ${this.siteName}`)}`;
  }
}

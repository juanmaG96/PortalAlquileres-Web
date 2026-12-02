import { Component, Input, Inject, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser, NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OfferType, PropertySummary, PropertyType } from '../../../../core/models/property.model';
import { TenantService } from '../../../../core/services/tenant.service';
import { ShareModalComponent } from '../../../../shared/components/share-modal/share-modal.component';

@Component({
  selector: 'app-property-card',
  standalone: true,
  imports: [CommonModule, NgOptimizedImage, RouterLink, ShareModalComponent],
  templateUrl: './property-card.component.html'
})
export class PropertyCardComponent {
  @Input({ required: true }) property!: PropertySummary;
  @Input() priority = false;

  public tenantService = inject(TenantService);

  showShareModal = false;
  isBrowser = false;
  fallbackImage = 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&q=80';

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  get propertyTypeLabel(): string {
    switch (this.property.propertyType) {
      case PropertyType.House: return 'Casa';
      case PropertyType.Apartment: return this.tenantService.tenant.dialect.apartment;
      case PropertyType.Commercial: return 'Comercial';
      case PropertyType.Land: return 'Terreno';
      case PropertyType.Room: return 'Habitación';
      case PropertyType.Residence: return 'Residencia';
      default: return 'Inmueble';
    }
  }

  get isDemand(): boolean {
    return this.property.offerType === OfferType.Demand;
  }

  get formattedPrice(): string {
    const symbol = this.property.currency === 'USD' ? 'U$S' : '$';
    const locale = this.property.currency === 'ARS' ? 'es-AR' : 'es-UY';
    return `${symbol} ${this.property.price.toLocaleString(locale)}`;
  }

  get propertyShareUrl(): string {
    if (this.isBrowser) {
      return `${window.location.origin}/propiedad/${this.property.id}`;
    }
    return '';
  }

  get shareSummaryText(): string {
    return `${this.property.title} - ${this.formattedPrice} en ${this.property.city}`;
  }

  get mobileMapGeoLink(): string {
    if (this.property.latitude && this.property.longitude) {
      return `https://www.google.com/maps/search/?api=1&query=${this.property.latitude},${this.property.longitude}`;
    }
    const escapedAddr = encodeURIComponent(`${this.property.address}, ${this.property.city}, ${this.tenantService.tenant.country}`);
    return `https://www.google.com/maps/search/?api=1&query=${escapedAddr}`;
  }

  async shareProperty(event: Event): Promise<void> {
    event.preventDefault();
    event.stopPropagation();

    const shareData = {
      title: this.property.title,
      text: this.shareSummaryText,
      url: this.propertyShareUrl
    };

    if (this.isBrowser && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback al modal propio si el usuario cancela o falla el share nativo
      }
    }
    this.showShareModal = true;
  }

  closeShareModal(): void {
    this.showShareModal = false;
  }
}

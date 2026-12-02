import {
  Component,
  OnInit,
  OnDestroy,
  ElementRef,
  HostListener,
  ViewChild,
  Inject,
  PLATFORM_ID,
  inject
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PropertyService } from '../../../../core/services/property.service';
import { PropertyDetail, PropertyType, OfferType } from '../../../../core/models/property.model';
import { TenantService } from '../../../../core/services/tenant.service';
import { ShareModalComponent } from '../../../../shared/components/share-modal/share-modal.component';

@Component({
  selector: 'app-property-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, ShareModalComponent],
  templateUrl: './property-detail.component.html'
})
export class PropertyDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly propertyService = inject(PropertyService);
  public readonly tenantService = inject(TenantService);

  @ViewChild('detailMapContainer') detailMapContainer?: ElementRef;

  property: PropertyDetail | null = null;
  loading = true;
  error: string | null = null;

  allImages: string[] = [];
  selectedImageIndex = 0;
  leafletMap: any = null;
  mapInteractive = false;
  isBrowser = false;

  get siteName(): string { return this.tenantService.tenant.siteName; }
  fallbackImage = 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80';

  showShareModal = false;
  showImageModal = false;

  touchStartX = 0;
  touchEndX = 0;

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadProperty(id);
    } else {
      this.error = 'No se proporcionó un ID válido.';
      this.loading = false;
    }
  }

  retryLoad(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadProperty(id);
    }
  }

  private loadProperty(id: string): void {
    this.loading = true;
    this.error = null;

    this.propertyService.getPropertyById(id).subscribe({
      next: (res) => {
        this.property = res;
        this.setupImages();
        this.loading = false;

        if (this.isBrowser) {
          setTimeout(() => this.initLeafletMap(), 150);
        }
      },
      error: (err) => {
        console.error('Error cargando propiedad:', err);
        this.error = 'No se pudo encontrar la propiedad solicitada. Es posible que haya sido eliminada o pausada.';
        this.loading = false;
      }
    });
  }

  private setupImages(): void {
    if (!this.property) return;

    if (this.property.imageUrls && this.property.imageUrls.length > 0) {
      this.allImages = [...this.property.imageUrls];
    } else if (this.property.coverImageUrl) {
      this.allImages = [this.property.coverImageUrl];
    } else {
      this.allImages = [this.fallbackImage];
    }
  }

  // --- Helpers de la Vista ---

  get currentImage(): string {
    return this.allImages[this.selectedImageIndex];
  }

  get propertyTypeLabel(): string {
    if (!this.property) return '';
    switch (this.property.propertyType) {
      case PropertyType.House: return 'Casa';
      case PropertyType.Apartment: return this.tenantService.tenant.dialect.apartment;
      case PropertyType.Commercial: return 'Comercial';
      case PropertyType.Land: return 'Terreno';
      case PropertyType.Room: return 'Habitación';
      case PropertyType.Residence: return 'Residencia Estudiantil';
      default: return 'Inmueble';
    }
  }

  get isDemand(): boolean {
    return this.property?.offerType === OfferType.Demand;
  }

  get formattedPrice(): string {
    if (!this.property) return '';
    const symbol = this.property.currency === 'USD' ? 'U$S' : '$';
    const locale = this.property.currency === 'ARS' ? 'es-AR' : 'es-UY';
    return `${symbol} ${this.property.price.toLocaleString(locale)}`;
  }

  get cleanPhone(): string {
    if (!this.property?.contactPhone) return '';
    return this.property.contactPhone.replace(/[^\d+]/g, '');
  }

  get telUrl(): string {
    return this.cleanPhone ? `tel:${this.cleanPhone}` : '';
  }

  get whatsappUrl(): string {
    if (!this.property) return '#';
    const waDigits = this.cleanPhone.replace(/\+/g, '');
    const message = encodeURIComponent(
      `¡Hola! Vi tu publicación "${this.property.title}" en ${this.siteName} y estoy interesado en obtener más información.`
    );
    return `https://wa.me/${waDigits}?text=${message}`;
  }

  get hasExactCoordinates(): boolean {
    return this.property?.latitude != null && this.property?.longitude != null;
  }

  get mobileMapGeoLink(): string {
    if (!this.property) return '#';
    if (this.property.latitude && this.property.longitude) {
      return `https://www.google.com/maps/search/?api=1&query=${this.property.latitude},${this.property.longitude}`;
    }
    const escapedAddr = encodeURIComponent(
      `${this.property.address}, ${this.property.city}, ${this.tenantService.tenant.province}, ${this.tenantService.tenant.country}`
    );
    return `https://www.google.com/maps/search/?api=1&query=${escapedAddr}`;
  }

  // --- Lógica de Galería y Teclado ---

  openImageModal(): void {
    this.showImageModal = true;
  }

  closeImageModal(): void {
    this.showImageModal = false;
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.showImageModal) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeImageModal();
    } else if (event.key === 'ArrowLeft' && this.allImages.length > 1) {
      event.preventDefault();
      this.prevImage();
    } else if (event.key === 'ArrowRight' && this.allImages.length > 1) {
      event.preventDefault();
      this.nextImage();
    }
  }

  onTouchStart(event: TouchEvent): void {
    this.touchStartX = event.changedTouches[0].screenX;
  }

  onTouchEnd(event: TouchEvent): void {
    this.touchEndX = event.changedTouches[0].screenX;
    this.handleSwipe();
  }

  handleSwipe(): void {
    if (this.allImages.length <= 1) return;

    const swipeThreshold = 50;
    const diff = this.touchStartX - this.touchEndX;

    if (Math.abs(diff) > swipeThreshold) {
      if (diff > 0) {
        this.nextImage();
      } else {
        this.prevImage();
      }
    }
  }

  nextImage(): void {
    this.selectedImageIndex =
      this.selectedImageIndex < this.allImages.length - 1 ? this.selectedImageIndex + 1 : 0;
  }

  prevImage(): void {
    this.selectedImageIndex =
      this.selectedImageIndex > 0 ? this.selectedImageIndex - 1 : this.allImages.length - 1;
  }

  selectImage(index: number): void {
    this.selectedImageIndex = index;
  }

  // --- Lógica de Compartir ---

  get propertyShareUrl(): string {
    if (this.isBrowser && this.property) {
      return `${window.location.origin}/propiedad/${this.property.id}`;
    }
    return '';
  }

  get shareSummaryText(): string {
    if (!this.property) return '';
    return `${this.property.title} - ${this.formattedPrice} en ${this.property.city}`;
  }

  async shareProperty(event?: Event): Promise<void> {
    if (event) event.stopPropagation();
    if (!this.property) return;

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
        // Fallback a nuestro modal si cancelan el nativo
      }
    }

    this.showShareModal = true;
  }

  closeShareModal(): void {
    this.showShareModal = false;
  }

  // --- Lógica del Mapa con Protección Anti Scroll-Trap en Móvil ---

  toggleMapInteraction(): void {
    this.mapInteractive = !this.mapInteractive;
    this.applyMapInteractionState();
  }

  private applyMapInteractionState(): void {
    if (!this.leafletMap) return;
    if (this.mapInteractive) {
      this.leafletMap.dragging?.enable();
      this.leafletMap.touchZoom?.enable();
      this.leafletMap.doubleClickZoom?.enable();
    } else {
      this.leafletMap.dragging?.disable();
      this.leafletMap.touchZoom?.disable();
      this.leafletMap.doubleClickZoom?.disable();
    }
  }

  private async initLeafletMap(): Promise<void> {
    if (!this.isBrowser || !this.detailMapContainer || !this.property || this.leafletMap) return;

    const defaultCoords = this.tenantService.tenant.defaultCoordinates;
    const lat = this.property.latitude ?? defaultCoords.lat;
    const lon = this.property.longitude ?? defaultCoords.lng;

    // En escritorio habilitamos arrastre por defecto (sin zoom de rueda para no frenar scroll);
    // en móvil/tablet iniciamos bloqueado para evitar scroll-trap al deslizar la página.
    const isDesktopViewport = window.innerWidth >= 1024;
    this.mapInteractive = isDesktopViewport;

    try {
      const leafletModule = await import('leaflet');
      const L = leafletModule.default ? leafletModule.default : leafletModule;

      const iconDefault = L.icon({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });
      L.Marker.prototype.options.icon = iconDefault;

      this.leafletMap = L.map(this.detailMapContainer.nativeElement, {
        scrollWheelZoom: false,
        dragging: this.mapInteractive,
        touchZoom: this.mapInteractive,
        doubleClickZoom: this.mapInteractive
      }).setView([lat, lon], 15);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
      }).addTo(this.leafletMap);

      const marker = L.marker([lat, lon]).addTo(this.leafletMap);
      marker.bindPopup(`<b>${this.property.title}</b>`).openPopup();
    } catch (e) {
      console.error('Error cargando Leaflet en detalle:', e);
    }
  }

  ngOnDestroy(): void {
    if (this.leafletMap) {
      this.leafletMap.remove();
      this.leafletMap = null;
    }
  }
}

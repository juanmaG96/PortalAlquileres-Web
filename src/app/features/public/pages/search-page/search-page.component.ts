import { Component, OnInit, PLATFORM_ID, ViewChild, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PropertyService } from '../../../../core/services/property.service';
import { PagedResult, PropertySearchFilter, PropertySummary } from '../../../../core/models/property.model';
import { SearchBarComponent } from '../../components/search-bar/search-bar.component';
import { PropertyCardComponent } from '../../components/property-card/property-card.component';
import { TenantService } from '../../../../core/services/tenant.service';

export type PaginationItem = number | 'ellipsis';

@Component({
  selector: 'app-search-page',
  standalone: true,
  imports: [CommonModule, RouterLink, SearchBarComponent, PropertyCardComponent],
  templateUrl: './search-page.component.html'
})
export class SearchPageComponent implements OnInit {
  @ViewChild(SearchBarComponent) searchBar?: SearchBarComponent;

  public tenantService = inject(TenantService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly propertyService = inject(PropertyService);

  results: PagedResult<PropertySummary> | null = null;
  loading = false;
  error: string | null = null;

  activeFilter: PropertySearchFilter = {
    city: this.tenantService.tenant.city,
    propertyType: null,
    offerType: null,
    rooms: null,
    maxPrice: null,
    keyword: '',
    page: 1,
    pageSize: 12
  };

  get cityName(): string { return this.tenantService.tenant.city; }
  get siteName(): string { return this.tenantService.tenant.siteName; }
  get apartmentLabel(): string { return this.tenantService.tenant.dialect.apartments; }
  get supportsCommercial(): boolean { return this.tenantService.tenant.supportsCommercial; }

  get hasActiveFilters(): boolean {
    return (
      this.activeFilter.propertyType !== null && this.activeFilter.propertyType !== undefined ||
      this.activeFilter.rooms !== null && this.activeFilter.rooms !== undefined ||
      this.activeFilter.maxPrice !== null && this.activeFilter.maxPrice !== undefined ||
      Boolean(this.activeFilter.keyword && this.activeFilter.keyword.trim().length > 0)
    );
  }

  get paginationItems(): PaginationItem[] {
    if (!this.results || this.results.totalPages <= 1) return [];
    const total = this.results.totalPages;
    const current = this.results.page;

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages = new Set<number>([1, total, current, current - 1, current + 1]);
    if (current <= 3) {
      pages.add(2);
      pages.add(3);
      pages.add(4);
    } else if (current >= total - 2) {
      pages.add(total - 1);
      pages.add(total - 2);
      pages.add(total - 3);
    }

    const sorted = Array.from(pages)
      .filter(p => p >= 1 && p <= total)
      .sort((a, b) => a - b);

    const items: PaginationItem[] = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
        items.push('ellipsis');
      }
      items.push(sorted[i]);
    }
    return items;
  }

  ngOnInit(): void {
    this.loadProperties();
  }

  onFilterChanged(newFilter: Partial<PropertySearchFilter>): void {
    this.activeFilter = {
      ...this.activeFilter,
      ...newFilter,
      page: 1
    };
    this.loadProperties();
  }

  resetAllFilters(): void {
    if (this.searchBar) {
      this.searchBar.resetFilters();
      return;
    }
    this.onFilterChanged({
      city: this.cityName,
      propertyType: null,
      rooms: null,
      maxPrice: null,
      keyword: ''
    });
  }

  retryLoad(): void {
    this.loadProperties();
  }

  goToPage(page: number): void {
    if (this.results && page >= 1 && page <= this.results.totalPages && page !== this.results.page) {
      this.activeFilter.page = page;
      this.loadProperties();
      if (isPlatformBrowser(this.platformId)) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  private loadProperties(): void {
    this.loading = true;
    this.error = null;

    this.propertyService.getProperties(this.activeFilter).subscribe({
      next: (data) => {
        this.results = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching properties:', err);
        this.error = 'No se pudieron cargar los inmuebles. Por favor verifica la conexión con el servidor.';
        this.loading = false;
      }
    });
  }
}

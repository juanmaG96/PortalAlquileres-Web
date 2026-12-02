import { Component, OnInit, OnDestroy, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { PropertySearchFilter, PropertyType } from '../../../../core/models/property.model';
import { TenantService } from '../../../../core/services/tenant.service';

export interface CategoryOption {
  value: PropertyType | null;
  label: string;
  shortLabel: string;
  icon: string;
}

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './search-bar.component.html'
})
export class SearchBarComponent implements OnInit, OnDestroy {
  @Output() filterChanged = new EventEmitter<Partial<PropertySearchFilter>>();

  searchForm!: FormGroup;
  private readonly tenantService = inject(TenantService);
  private readonly fb = inject(FormBuilder);

  propertyTypes: CategoryOption[] = [];
  mobileFiltersOpen = false;

  readonly roomOptions: { value: number | null; label: string }[] = [
    { value: null, label: 'Cualquier cantidad' },
    { value: 1, label: '1+ dormitorios' },
    { value: 2, label: '2+ dormitorios' },
    { value: 3, label: '3+ dormitorios' },
    { value: 4, label: '4+ dormitorios' }
  ];

  get defaultCity(): string {
    return this.tenantService.tenant.city;
  }

  get currencyHint(): string {
    return this.tenantService.tenant.defaultCurrency === 'ARS' ? 'ARS $' : 'UYU $';
  }

  get selectedPropertyType(): PropertyType | null {
    const raw = this.searchForm?.get('propertyType')?.value;
    return raw === null || raw === undefined || raw === '' || raw === 'null' ? null : Number(raw);
  }

  get hasKeyword(): boolean {
    const kw = this.searchForm?.get('keyword')?.value;
    return typeof kw === 'string' && kw.trim().length > 0;
  }

  get secondaryFiltersCount(): number {
    if (!this.searchForm) return 0;
    let count = 0;
    const rooms = this.searchForm.get('rooms')?.value;
    const maxPrice = this.searchForm.get('maxPrice')?.value;
    if (rooms !== null && rooms !== undefined && rooms !== '') count++;
    if (maxPrice !== null && maxPrice !== undefined && maxPrice !== '') count++;
    return count;
  }

  get hasActiveFilters(): boolean {
    if (!this.searchForm) return false;
    return (
      this.selectedPropertyType !== null ||
      this.secondaryFiltersCount > 0 ||
      this.hasKeyword
    );
  }

  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.setupPropertyTypes();

    this.searchForm = this.fb.group({
      location: [this.defaultCity],
      propertyType: [null],
      rooms: [null],
      maxPrice: [null],
      keyword: ['']
    });

    this.searchForm.valueChanges
      .pipe(
        debounceTime(400),
        distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
        takeUntil(this.destroy$)
      )
      .subscribe(values => {
        this.emitFilter(values);
      });
  }

  private setupPropertyTypes(): void {
    const supportsCommercial = this.tenantService.tenant.supportsCommercial;
    const aptLabel = this.tenantService.tenant.dialect.apartment;

    this.propertyTypes = [
      { value: null, label: 'Todas las categorías', shortLabel: 'Todos', icon: 'fa-solid fa-border-all' },
      { value: PropertyType.Room, label: 'Habitación', shortLabel: 'Habitación', icon: 'fa-solid fa-bed' },
      { value: PropertyType.Residence, label: 'Residencia Estudiantil', shortLabel: 'Residencia', icon: 'fa-solid fa-users' },
      { value: PropertyType.Apartment, label: aptLabel, shortLabel: aptLabel, icon: 'fa-solid fa-building' },
      { value: PropertyType.House, label: 'Casa', shortLabel: 'Casa', icon: 'fa-solid fa-house' }
    ];

    if (supportsCommercial) {
      this.propertyTypes.push(
        { value: PropertyType.Commercial, label: 'Local Comercial', shortLabel: 'Comercial', icon: 'fa-solid fa-shop' },
        { value: PropertyType.Land, label: 'Terreno', shortLabel: 'Terreno', icon: 'fa-solid fa-mountain-sun' }
      );
    }
  }

  toggleMobileFilters(): void {
    this.mobileFiltersOpen = !this.mobileFiltersOpen;
  }

  selectCategoryChip(value: PropertyType | null): void {
    const nextValue = this.selectedPropertyType === value && value !== null ? null : value;
    this.searchForm.patchValue({ propertyType: nextValue });
  }

  clearKeyword(): void {
    this.searchForm.patchValue({ keyword: '' });
  }

  resetFilters(): void {
    this.searchForm.reset(
      {
        location: this.defaultCity,
        propertyType: null,
        rooms: null,
        maxPrice: null,
        keyword: ''
      },
      { emitEvent: false }
    );
    this.emitFilter(this.searchForm.value);
  }

  onSearchSubmit(): void {
    this.emitFilter(this.searchForm.value);
    this.mobileFiltersOpen = false;
  }

  private emitFilter(values: Record<string, unknown>): void {
    const parseNumber = (val: unknown): number | null => {
      if (val === null || val === undefined || val === '' || val === 'null' || val === 'undefined') {
        return null;
      }
      const parsed = Number(val);
      return isNaN(parsed) ? null : parsed;
    };

    const rawLocation = typeof values['location'] === 'string' ? values['location'].trim() : '';
    const rawKeyword = typeof values['keyword'] === 'string' ? values['keyword'].trim() : '';

    const filter: Partial<PropertySearchFilter> = {
      city: rawLocation || this.defaultCity,
      propertyType: parseNumber(values['propertyType']),
      rooms: parseNumber(values['rooms']),
      maxPrice: parseNumber(values['maxPrice']),
      keyword: rawKeyword
    };

    this.filterChanged.emit(filter);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

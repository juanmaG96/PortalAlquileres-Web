import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { PropertyService } from '../../../../core/services/property.service';
import { AuthService } from '../../../../core/services/auth.service';
import { PropertySummary, PropertyType } from '../../../../core/models/property.model';
import { TenantService } from '../../../../core/services/tenant.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';

interface PendingConfirmAction {
  type: 'delete' | 'restore';
  id: string;
  title: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, ConfirmDialogComponent],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit, OnDestroy {
  public readonly authService = inject(AuthService);
  public readonly tenantService = inject(TenantService);
  private readonly propertyService = inject(PropertyService);
  private readonly router = inject(Router);

  properties: PropertySummary[] = [];
  loading = true;
  isLoggingOut = false;
  error: string | null = null;
  actionMessage: string | null = null;

  currentTab: 'active' | 'trash' = 'active';
  searchTerm = '';
  statusFilter: 'all' | 'active' | 'paused' = 'all';

  // Métricas reales persistidas de publicaciones no eliminadas
  stats = {
    active: 0,
    paused: 0,
    premium: 0
  };

  pendingAction: PendingConfirmAction | null = null;
  isConfirmProcessing = false;
  fallbackImage = 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=200&q=80';

  private messageTimer: ReturnType<typeof setTimeout> | null = null;

  get cityName(): string {
    return this.tenantService.tenant.city;
  }

  get filteredProperties(): PropertySummary[] {
    const term = this.searchTerm.trim().toLowerCase();

    return this.properties.filter(prop => {
      if (this.currentTab === 'active') {
        if (this.statusFilter === 'active' && prop.status !== 1) return false;
        if (this.statusFilter === 'paused' && prop.status === 1) return false;
      }

      if (!term) return true;

      const typeLabel = this.getPropertyTypeLabel(prop.propertyType).toLowerCase();
      return (
        prop.title.toLowerCase().includes(term) ||
        prop.address.toLowerCase().includes(term) ||
        typeLabel.includes(term)
      );
    });
  }

  get hasLocalFilters(): boolean {
    return this.searchTerm.trim().length > 0 || (this.currentTab === 'active' && this.statusFilter !== 'all');
  }

  ngOnInit(): void {
    this.loadProperties();
  }

  setTab(tab: 'active' | 'trash'): void {
    if (this.currentTab === tab) return;
    this.currentTab = tab;
    this.statusFilter = 'all';
    this.searchTerm = '';
    this.loadProperties();
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm = target.value;
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.statusFilter = 'all';
  }

  loadProperties(): void {
    this.loading = true;
    this.error = null;

    const showDeleted = this.currentTab === 'trash';

    this.propertyService.getAdminProperties({
      page: 1,
      pageSize: 50,
      city: this.cityName,
      includeInactive: true,
      showDeleted
    }).subscribe({
      next: (res) => {
        this.properties = res.items;
        if (this.currentTab === 'active') {
          this.recalculateStats();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar propiedades en dashboard:', err);
        this.error = 'No se pudieron cargar los inmuebles para administración. Verifica tu conexión o sesión.';
        this.loading = false;
      }
    });
  }

  private recalculateStats(): void {
    if (this.currentTab !== 'active') return;
    this.stats = {
      active: this.properties.filter(p => p.status === 1).length,
      paused: this.properties.filter(p => p.status !== 1).length,
      premium: this.properties.filter(p => p.isPremium).length
    };
  }

  getPropertyTypeLabel(type: PropertyType): string {
    switch (type) {
      case PropertyType.House: return 'Casa';
      case PropertyType.Apartment: return this.tenantService.tenant.dialect.apartment;
      case PropertyType.Commercial: return 'Comercial';
      case PropertyType.Land: return 'Terreno';
      case PropertyType.Room: return 'Habitación';
      case PropertyType.Residence: return 'Residencia';
      default: return 'Inmueble';
    }
  }

  formatPrice(price: number, currency: string): string {
    const symbol = currency === 'USD' ? 'U$S' : '$';
    const locale = currency === 'ARS' ? 'es-AR' : 'es-UY';
    return `${symbol} ${price.toLocaleString(locale)}`;
  }

  editProperty(id: string): void {
    this.router.navigate(['/gestion-portal-propiedades/propiedades/editar', id]);
  }

  toggleStatus(prop: PropertySummary): void {
    const previousStatus = prop.status;
    prop.status = prop.status === 1 ? 0 : 1;
    this.recalculateStats();
    this.error = null;

    this.propertyService.togglePropertyStatus(prop.id).subscribe({
      next: () => {
        const estadoStr = prop.status === 1 ? 'Activa' : 'Pausada';
        this.showActionMessage(`La publicación "${prop.title}" ahora está ${estadoStr}.`);
      },
      error: (err) => {
        prop.status = previousStatus;
        this.recalculateStats();
        console.error('Error al cambiar el estado:', err);
        this.error = `No se pudo cambiar el estado de "${prop.title}". Intenta nuevamente.`;
      }
    });
  }

  requestDelete(prop: PropertySummary): void {
    this.pendingAction = {
      type: 'delete',
      id: prop.id,
      title: prop.title
    };
  }

  requestRestore(prop: PropertySummary): void {
    this.pendingAction = {
      type: 'restore',
      id: prop.id,
      title: prop.title
    };
  }

  cancelConfirm(): void {
    if (this.isConfirmProcessing) return;
    this.pendingAction = null;
  }

  executePendingAction(): void {
    if (!this.pendingAction || this.isConfirmProcessing) return;

    const { type, id, title } = this.pendingAction;
    this.isConfirmProcessing = true;
    this.error = null;

    if (type === 'delete') {
      this.propertyService.deleteProperty(id).subscribe({
        next: () => {
          this.properties = this.properties.filter(p => p.id !== id);
          this.recalculateStats();
          this.isConfirmProcessing = false;
          this.pendingAction = null;
          this.showActionMessage(`La propiedad "${title}" fue movida a la papelera.`);
        },
        error: (err) => {
          console.error('Error eliminando propiedad:', err);
          this.isConfirmProcessing = false;
          this.pendingAction = null;
          this.error = `No se pudo eliminar "${title}". El servidor rechazó la operación o falló la conexión.`;
        }
      });
    } else {
      this.propertyService.restoreProperty(id).subscribe({
        next: () => {
          this.properties = this.properties.filter(p => p.id !== id);
          this.isConfirmProcessing = false;
          this.pendingAction = null;
          this.showActionMessage(`La propiedad "${title}" fue restaurada correctamente.`);
        },
        error: (err) => {
          console.error('Error restaurando propiedad:', err);
          this.isConfirmProcessing = false;
          this.pendingAction = null;
          this.error = `No se pudo restaurar "${title}". Intenta nuevamente en unos segundos.`;
        }
      });
    }
  }

  logout(): void {
    if (this.isLoggingOut) return;
    this.isLoggingOut = true;

    this.authService.logout().subscribe({
      next: () => {
        this.isLoggingOut = false;
        this.router.navigate(['/gestion-portal-propiedades/login']);
      },
      error: (err) => {
        console.error('Error al cerrar sesión en el servidor:', err);
        this.isLoggingOut = false;
        this.router.navigate(['/gestion-portal-propiedades/login']);
      }
    });
  }

  private showActionMessage(msg: string): void {
    this.actionMessage = msg;
    if (this.messageTimer) clearTimeout(this.messageTimer);
    this.messageTimer = setTimeout(() => {
      this.actionMessage = null;
    }, 3500);
  }

  ngOnDestroy(): void {
    if (this.messageTimer) {
      clearTimeout(this.messageTimer);
      this.messageTimer = null;
    }
  }
}

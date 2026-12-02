import { Component, Inject, PLATFORM_ID, inject, OnInit } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterOutlet, RouterLink } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { AuthService } from './core/services/auth.service';
import { TenantService } from './core/services/tenant.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  public authService = inject(AuthService);
  public tenantService = inject(TenantService);
  private titleService = inject(Title);
  private metaService = inject(Meta);

  private readonly themeStorageKey = 'rentalsync-theme';

  get siteName() { return this.tenantService.tenant.siteName; }
  get cityName() { return this.tenantService.tenant.city; }
  get provinceName() { return this.tenantService.tenant.province; }
  get country() { return this.tenantService.tenant.country; }
  get apartmentLabel() { return this.tenantService.tenant.dialect.apartment; }
  get supportsCommercial() { return this.tenantService.tenant.supportsCommercial; }
  
  isDarkMode = false;
  isBrowser = false;

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
    if (this.isBrowser) {
      const savedTheme = localStorage.getItem(this.themeStorageKey);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        this.isDarkMode = savedTheme === 'dark';
      } else {
        this.isDarkMode = document.documentElement.classList.contains('dark') ||
          window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      this.updateDarkModeClass();
    }
  }

  ngOnInit(): void {
    // Seteamos el título de la pestaña y la descripción SEO dinámicamente
    this.titleService.setTitle(`${this.siteName} - Portal Alquileres`);
    
    const categoriesCopy = this.supportsCommercial
      ? `casas, ${this.apartmentLabel.toLowerCase()}s y locales comerciales`
      : `casas, ${this.apartmentLabel.toLowerCase()}s, habitaciones y residencias estudiantiles`;

    this.metaService.updateTag({ 
      name: 'description', 
      content: `Busca y encuentra los mejores alquileres de ${categoriesCopy} en ${this.cityName}, ${this.provinceName}, ${this.country}. Plataforma administrada.` 
    });
  }

  toggleDarkMode(): void {
    this.isDarkMode = !this.isDarkMode;
    if (this.isBrowser) {
      localStorage.setItem(this.themeStorageKey, this.isDarkMode ? 'dark' : 'light');
      this.updateDarkModeClass();
    }
  }

  private updateDarkModeClass(): void {
    if (this.isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }
}
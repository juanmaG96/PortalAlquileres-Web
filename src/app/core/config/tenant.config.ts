export interface TenantConfig {
  id: string;
  city: string;
  province: string;
  country: string;
  siteName: string;
  logoUrl: string;
  defaultCurrency: string;
  dialect: {
    apartment: string;
    apartments: string;
  };
  tallyFormId: string;
  whatsappNumber: string;
  contactEmail: string;
  cdnBaseUrl: string;
}

export const TENANT_CONFIGS: Record<string, TenantConfig> = {
  paysandu: {
    id: 'paysandu',
    city: 'Paysandú',
    province: 'Paysandú',
    country: 'Uruguay',
    siteName: 'Alquileres Paysandú',
    logoUrl: '/assets/logo-paysandu.svg',
    defaultCurrency: '$',
    dialect: {
      apartment: 'Apartamento',
      apartments: 'apartamentos'
    },
    tallyFormId: 'NpNPxB',
    whatsappNumber: '5493442000000',
    contactEmail: 'contacto@alquilerespaysandu.com',
    cdnBaseUrl: 'https://cdn.alquilerespaysandu.com'
  },
  cdelu: {
    id: 'cdelu',
    city: 'Concepción del Uruguay',
    province: 'Entre Ríos',
    country: 'Argentina',
    siteName: 'Portal Alquileres',
    logoUrl: '/assets/logo-paysandu.svg', // Update if necessary
    defaultCurrency: 'ARS',
    dialect: {
      apartment: 'Departamento',
      apartments: 'departamentos'
    },
    tallyFormId: 'NpNPxB',
    whatsappNumber: '5493442000000',
    contactEmail: 'contacto@test.com',
    cdnBaseUrl: 'https://cdn.test.com'
  }
};

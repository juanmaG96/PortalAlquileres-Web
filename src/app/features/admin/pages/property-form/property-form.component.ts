import { Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { PropertyService } from '../../../../core/services/property.service';
import { UploadService } from '../../../../core/services/upload.service';
import { OfferType, PropertyDetail, PropertyType } from '../../../../core/models/property.model';
import { TenantService } from '../../../../core/services/tenant.service';
import imageCompression from 'browser-image-compression';

export interface FormValidationError {
  fieldId: string;
  label: string;
  message: string;
}

@Component({
  selector: 'app-property-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './property-form.component.html'
})
export class PropertyFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly propertyService = inject(PropertyService);
  private readonly uploadService = inject(UploadService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly tenantService = inject(TenantService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  propertyForm!: FormGroup;
  isEditMode = false;
  propertyId: string | null = null;
  isSubmitting = false;
  isUploadingImage = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  uploadError: string | null = null;
  validationSummary: FormValidationError[] = [];

  get defaultCity(): string { return this.tenantService.tenant.city; }
  get apartamentLabel(): string { return this.tenantService.tenant.dialect.apartment; }

  propertyTypes: { value: PropertyType; label: string }[] = [];

  offerTypes = [
    { value: OfferType.Rent, label: 'En Alquiler (Oferta)' },
    { value: OfferType.Demand, label: 'Busco Alquiler (Demanda)' }
  ];

  currencies = [
    { value: 'UYU', label: '$ (UYU)' },
    { value: 'ARS', label: '$ (ARS)' },
    { value: 'USD', label: 'U$S (USD)' }
  ];

  ngOnInit(): void {
    this.setupPropertyTypes();
    this.initForm();

    this.propertyId = this.route.snapshot.paramMap.get('id');
    if (this.propertyId) {
      this.isEditMode = true;
      this.loadPropertyData(this.propertyId);
    }
  }

  private setupPropertyTypes(): void {
    const isPaysandu = this.tenantService.tenant.id === 'paysandu';

    if (isPaysandu) {
      this.propertyTypes = [
        { value: PropertyType.House, label: 'Casa' },
        { value: PropertyType.Apartment, label: this.apartamentLabel },
        { value: PropertyType.Room, label: 'Habitación' },
        { value: PropertyType.Residence, label: 'Residencia' }
      ];
    } else {
      this.propertyTypes = [
        { value: PropertyType.House, label: 'Casa' },
        { value: PropertyType.Apartment, label: this.apartamentLabel },
        { value: PropertyType.Commercial, label: 'Local Comercial' },
        { value: PropertyType.Land, label: 'Terreno' },
        { value: PropertyType.Room, label: 'Habitación' },
        { value: PropertyType.Residence, label: 'Residencia' }
      ];
    }
  }

  private initForm(): void {
    this.propertyForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(150)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      price: [null, [Validators.required, Validators.min(1)]],
      currency: [this.tenantService.tenant.defaultCurrency === '$' ? 'UYU' : 'ARS', [Validators.required]],
      rooms: [1, [Validators.required, Validators.min(0)]],
      propertyType: [PropertyType.House, [Validators.required]],
      offerType: [OfferType.Rent, [Validators.required]],
      city: [{ value: this.defaultCity, disabled: true }, [Validators.required]],
      address: ['', [Validators.required]],
      contactPhone: ['', [Validators.required, Validators.pattern(/^[\d\s\+\-]{8,15}$/)]],
      imageUrls: [[]],
      isPremium: [false]
    });
  }

  private loadPropertyData(id: string): void {
    this.propertyService.getPropertyById(id).subscribe({
      next: (property) => {
        this.propertyForm.patchValue({
          title: property.title,
          description: property.description,
          price: property.price,
          currency: property.currency,
          rooms: property.rooms,
          propertyType: property.propertyType,
          offerType: property.offerType,
          city: property.city,
          address: property.address,
          contactPhone: property.contactPhone,
          imageUrls: property.imageUrls && property.imageUrls.length > 0
            ? property.imageUrls
            : (property.coverImageUrl ? [property.coverImageUrl] : []),
          isPremium: property.isPremium
        });
      },
      error: (err) => {
        console.error('Error al cargar datos del inmueble:', err);
        this.errorMessage = 'No se pudieron cargar los datos de la propiedad para edición.';
      }
    });
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const files = Array.from(input.files);
    this.isUploadingImage = true;
    this.uploadError = null;

    let uploadsCompleted = 0;
    const currentUrls = [...(this.propertyForm.get('imageUrls')?.value || [])];

    const options = { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true, fileType: 'image/webp' as const };

    const cityForUpload = this.tenantService.tenant.city;
    const propertyIdForUpload = this.propertyId || 'temp_property';

    for (const file of files) {
      try {
        const compressedFile = await imageCompression(file, options);
        this.uploadService.uploadImage(compressedFile, cityForUpload, propertyIdForUpload).subscribe({
          next: (response) => {
            currentUrls.push(response.url);
            uploadsCompleted++;

            if (uploadsCompleted === files.length) {
              this.propertyForm.patchValue({ imageUrls: currentUrls });
              this.propertyForm.markAsDirty();
              this.isUploadingImage = false;
              input.value = '';
            }
          },
          error: () => {
            uploadsCompleted++;
            this.uploadError = 'Error al subir una o más imágenes. Verifica el formato e intenta nuevamente.';
            if (uploadsCompleted === files.length) {
              this.propertyForm.patchValue({ imageUrls: currentUrls });
              this.isUploadingImage = false;
              input.value = '';
            }
          }
        });
      } catch {
        uploadsCompleted++;
        this.uploadError = 'Error al comprimir una o más imágenes.';
        if (uploadsCompleted === files.length) {
          this.isUploadingImage = false;
          input.value = '';
        }
      }
    }
  }

  setAsCover(index: number): void {
    const currentUrls: string[] = [...(this.propertyForm.get('imageUrls')?.value || [])];
    if (index <= 0 || index >= currentUrls.length) return;
    const [selected] = currentUrls.splice(index, 1);
    currentUrls.unshift(selected);
    this.propertyForm.patchValue({ imageUrls: currentUrls });
    this.propertyForm.markAsDirty();
  }

  removeImage(index: number): void {
    const currentUrls = [...(this.propertyForm.get('imageUrls')?.value || [])];
    currentUrls.splice(index, 1);
    this.propertyForm.patchValue({ imageUrls: currentUrls });
    this.propertyForm.markAsDirty();
  }

  focusField(fieldId: string): void {
    if (!this.isBrowser) return;
    const el = document.getElementById(fieldId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => el.focus(), 150);
    }
  }

  private collectValidationErrors(): FormValidationError[] {
    const errors: FormValidationError[] = [];

    const titleCtrl = this.propertyForm.get('title');
    if (titleCtrl?.invalid) {
      errors.push({
        fieldId: 'prop-title',
        label: 'Título de la Publicación',
        message: titleCtrl.hasError('required')
          ? 'El título es obligatorio.'
          : 'El título debe tener entre 10 y 150 caracteres.'
      });
    }

    const descCtrl = this.propertyForm.get('description');
    if (descCtrl?.invalid) {
      errors.push({
        fieldId: 'prop-description',
        label: 'Descripción Detallada',
        message: 'La descripción es obligatoria (mínimo 10 caracteres).'
      });
    }

    const priceCtrl = this.propertyForm.get('price');
    if (priceCtrl?.invalid) {
      errors.push({
        fieldId: 'prop-price',
        label: 'Precio Mensual',
        message: priceCtrl.hasError('required')
          ? 'El precio mensual es obligatorio.'
          : 'El precio debe ser mayor a 0.'
      });
    }

    const roomsCtrl = this.propertyForm.get('rooms');
    if (roomsCtrl?.invalid) {
      errors.push({
        fieldId: 'prop-rooms',
        label: 'Cantidad de Dormitorios',
        message: 'Indica 0 (Monoambiente) o una cantidad mayor o igual a 0.'
      });
    }

    const addressCtrl = this.propertyForm.get('address');
    if (addressCtrl?.invalid) {
      errors.push({
        fieldId: 'prop-address',
        label: 'Dirección o Esquina',
        message: 'La dirección o esquina de referencia es obligatoria.'
      });
    }

    const phoneCtrl = this.propertyForm.get('contactPhone');
    if (phoneCtrl?.invalid) {
      errors.push({
        fieldId: 'prop-phone',
        label: 'Teléfono de Contacto (WhatsApp)',
        message: phoneCtrl.hasError('required')
          ? 'El teléfono de contacto es obligatorio.'
          : 'Usa entre 8 y 15 caracteres (solo números, espacios, "+" o "-").'
      });
    }

    return errors;
  }

  onSubmit(): void {
    if (this.isUploadingImage || this.isSubmitting) return;

    if (this.propertyForm.invalid) {
      this.propertyForm.markAllAsTouched();
      this.validationSummary = this.collectValidationErrors();
      if (this.validationSummary.length > 0) {
        this.focusField(this.validationSummary[0].fieldId);
      }
      return;
    }

    this.validationSummary = [];
    this.isSubmitting = true;
    this.errorMessage = null;
    this.successMessage = null;

    const formValues = this.propertyForm.getRawValue();

    const payload: Partial<PropertyDetail> = {
      title: formValues.title,
      description: formValues.description,
      price: Number(formValues.price),
      currency: formValues.currency,
      rooms: Number(formValues.rooms),
      propertyType: Number(formValues.propertyType),
      offerType: Number(formValues.offerType),
      city: formValues.city,
      address: formValues.address,
      contactPhone: formValues.contactPhone,
      imageUrls: formValues.imageUrls || [],
      isPremium: formValues.isPremium || false
    };

    if (this.isEditMode && this.propertyId) {
      payload.id = this.propertyId;
    }

    const request$ = this.isEditMode
      ? this.propertyService.updateProperty(this.propertyId!, payload)
      : this.propertyService.createProperty(payload);

    request$.subscribe({
      next: () => {
        this.isSubmitting = false;
        this.successMessage = this.isEditMode ? '¡Publicación actualizada con éxito!' : '¡Publicación creada con éxito!';
        setTimeout(() => this.router.navigate(['/gestion-portal-propiedades/dashboard']), 1400);
      },
      error: (err) => {
        console.error('Error del servidor:', err);
        this.isSubmitting = false;
        this.errorMessage = 'Ocurrió un error al guardar la publicación. Revisa los datos e intenta nuevamente.';
      }
    });
  }
}

import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TenantService } from '../../../core/services/tenant.service';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './contact.component.html'
})
export class ContactComponent implements OnInit {
  public tenantService = inject(TenantService);
  get apartmentLabel() { return this.tenantService.tenant.dialect.apartment; }
  get cityName() { return this.tenantService.tenant.city; }
  
  private sanitizer = inject(DomSanitizer);
  public safeTallyUrl!: SafeResourceUrl; 
  public whatsappUrl!: string;
  
  public contactEmail!: string; 

  ngOnInit() {
    const formId = this.tenantService.tenant.tallyFormId;
    const rawUrl = `https://tally.so/r/${formId}?transparentBackground=1`;
    this.safeTallyUrl = this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);

    const phone = this.tenantService.tenant.whatsappNumber;
    this.whatsappUrl = `https://wa.me/${phone}?text=Hola,%20quiero%20publicar%20mi%20inmueble`;

    this.contactEmail = this.tenantService.tenant.contactEmail;
  }
}
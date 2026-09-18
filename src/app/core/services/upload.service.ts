import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UploadResponse {
  url: string;
}

@Injectable({
  providedIn: 'root'
})
export class UploadService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/upload`;

  /**
   * Sube un archivo de imagen al endpoint POST /api/upload.
   * La petición es interceptada por authInterceptor que incluye el token JWT Bearer.
   * @param file Archivo de imagen seleccionado por el usuario.
   * @param city Nombre de la ciudad.
   * @param propertyId ID de la propiedad o temporal.
   */
  uploadImage(file: File, city: string, propertyId: string): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('city', city);
    formData.append('propertyId', propertyId);
    return this.http.post<UploadResponse>(this.apiUrl, formData);
  }
}

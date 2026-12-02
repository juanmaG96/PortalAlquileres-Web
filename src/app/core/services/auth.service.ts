import { Injectable, inject, signal, computed, PLATFORM_ID, Inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Observable, tap, map, catchError, finalize, of } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  username: string;
  expiration: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/auth`;
  private isBrowser = false;

  private isAuthenticatedSignal = signal<boolean>(false);

  public readonly isLoggedInSignal = computed(() => this.isAuthenticatedSignal());
  public readonly currentUserSignal = signal<string | null>(null);

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
    // JWT token is no longer stored in localStorage.
    // It will be managed via HttpOnly cookies by the backend.
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials, { withCredentials: true }).pipe(
      tap(response => {
        this.isAuthenticatedSignal.set(true);
        this.currentUserSignal.set(response.username);
      })
    );
  }

  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, {}, { withCredentials: true }).pipe(
      finalize(() => {
        this.isAuthenticatedSignal.set(false);
        this.currentUserSignal.set(null);
      })
    );
  }

  isLoggedIn(): boolean {
    return this.isLoggedInSignal();
  }

  verifySession(): Observable<boolean> {
    if (!this.isBrowser) return of(false);
    return this.http.get<{username: string}>(`${this.apiUrl}/status`, { withCredentials: true }).pipe(
      tap(res => {
        this.isAuthenticatedSignal.set(true);
        this.currentUserSignal.set(res.username);
      }),
      map(() => true),
      catchError(() => {
        this.isAuthenticatedSignal.set(false);
        this.currentUserSignal.set(null);
        return of(false);
      })
    );
  }
}

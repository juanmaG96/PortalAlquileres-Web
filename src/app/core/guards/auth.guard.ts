import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { map, catchError, of } from 'rxjs';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.verifySession().pipe(
    map(isAuthenticated => {
      if (isAuthenticated) {
        return true;
      }
      return router.createUrlTree(['/admin/login'], {
        queryParams: { returnUrl: state.url }
      });
    }),
    catchError(() => {
      return of(router.createUrlTree(['/admin/login'], {
        queryParams: { returnUrl: state.url }
      }));
    })
  );
};

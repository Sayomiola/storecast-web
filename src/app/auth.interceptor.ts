import { Injectable } from '@angular/core';
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, from, switchMap, catchError, throwError, of } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const addAuth = (token: string | null) => token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
    const attempt = addAuth(this.auth.accessToken);
    return next.handle(attempt).pipe(
      catchError(err => {
        const url = req.url || '';
        const isAuthCall = url.includes('/auth/login') || url.includes('/auth/refresh');
        if (err.status === 401 && !isAuthCall && this.auth.refreshToken) {
          // Try to refresh once, then retry original request
          return from(this.auth.refresh()).pipe(
            switchMap(ok => {
              if (ok) {
                const retried = addAuth(this.auth.accessToken);
                return next.handle(retried);
              }
              this.auth.logout(false);
              return throwError(() => err);
            })
          );
        }
        return throwError(() => err);
      })
    );
  }
}

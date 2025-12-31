import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TelemetryService } from './telemetry.service';

@Injectable()
export class HttpErrorInterceptor implements HttpInterceptor {
  constructor(private telemetry: TelemetryService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const method = req.method || 'GET';
    const url = req.url || '';
    return next.handle(req).pipe(
      catchError((err: HttpErrorResponse) => {
        try {
          this.telemetry.event('http_error', {
            method,
            url,
            status: err.status,
            message: (err.error && (err.error.error || err.error.message)) || err.message || 'HTTP error'
          });
        } catch {}
        return throwError(() => err);
      })
    );
  }
}


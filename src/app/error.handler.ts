import { ErrorHandler, Injectable } from '@angular/core';
import { TelemetryService } from './telemetry.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private telemetry: TelemetryService) {}
  handleError(error: any): void {
    try { this.telemetry.error(error); } catch {}
    try { console.error('[global-error]', error); } catch {}
  }
}


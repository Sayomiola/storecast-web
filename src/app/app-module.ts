import { NgModule, provideBrowserGlobalErrorListeners, ErrorHandler } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { Layout } from './layout';
import { AuthInterceptor } from './auth.interceptor';
import { TelemetryService } from './telemetry.service';
import { GlobalErrorHandler } from './error.handler';
import { HttpErrorInterceptor } from './http-error.interceptor';

@NgModule({
  declarations: [
    App,
    Layout
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    AppRoutingModule
  ],
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: HttpErrorInterceptor, multi: true }
  ],
  bootstrap: [App],
  exports: [
    Layout
  ]
})
export class AppModule { }

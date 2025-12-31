import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';

interface TelemetryEvent {
  type: string;
  ts: number;
  props?: any;
}

@Injectable({ providedIn: 'root' })
export class TelemetryService {
  private endpoint: string | null;
  private userId: string | null = null;
  private email: string | null = null;

  constructor(private http: HttpClient, private auth: AuthService) {
    // Allow overriding endpoint via window; fallback to disabled (console only)
    const ep = (window as any).__telemetryEndpoint as string | undefined;
    this.endpoint = ep ? ep : null;
    try { this.userId = localStorage.getItem('sc_user_id'); } catch {}
    try { this.email = localStorage.getItem('sc_user_email'); } catch {}
  }

  setUser(id?: string | null, email?: string | null) {
    if (id) this.userId = id; if (email) this.email = email;
  }

  pageView(path?: string) {
    const p = path || (typeof location !== 'undefined' ? location.pathname + location.search : undefined);
    this.event('page_view', { path: p });
  }

  event(type: string, props?: any) {
    const ev: TelemetryEvent = { type, ts: Date.now(), props };
    // Always log to console in dev
    try { console.debug('[telemetry]', ev); } catch {}
    // Optionally ship to a backend if configured
    if (!this.endpoint) return;
    const payload = { userId: this.userId, email: this.email, ...ev } as any;
    try {
      if ((navigator as any)?.sendBeacon) {
        const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
        (navigator as any).sendBeacon(this.fullEndpoint(), blob);
      } else {
        this.http.post(this.fullEndpoint(), payload).toPromise().catch(() => {});
      }
    } catch { /* swallow */ }
  }

  error(err: any, ctx?: any) {
    const message = this.safeMsg(err);
    const stack = this.safeStack(err);
    this.event('error', { message, stack, context: ctx });
  }

  private fullEndpoint(): string {
    const ep = this.endpoint!;
    if (ep.startsWith('http')) return ep;
    const base = this.auth.api || '';
    return ep.startsWith('/') ? (base + ep) : (base + '/' + ep);
  }

  private safeMsg(e: any): string {
    try { return (e && (e.message || e.toString())) || 'Unknown error'; } catch { return 'Unknown error'; }
  }
  private safeStack(e: any): string | null {
    try { return e && e.stack ? String(e.stack) : null; } catch { return null; }
  }
}


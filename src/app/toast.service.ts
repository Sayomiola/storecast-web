import { Injectable } from '@angular/core';

export type ToastLevel = 'info' | 'success' | 'warn' | 'error';
export interface Toast { id: number; level: ToastLevel; message: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  private id = 1;
  private listeners: ((toasts: Toast[]) => void)[] = [];
  private toasts: Toast[] = [];

  subscribe(fn: (toasts: Toast[]) => void) { this.listeners.push(fn); fn(this.toasts); return () => this.unsubscribe(fn); }
  private unsubscribe(fn: (toasts: Toast[]) => void) { this.listeners = this.listeners.filter(x => x !== fn); }
  private emit() { for (const l of this.listeners) l(this.toasts); }

  show(level: ToastLevel, message: string, ms = 3500) {
    const t: Toast = { id: this.id++, level, message };
    this.toasts = [...this.toasts, t]; this.emit();
    setTimeout(() => { this.toasts = this.toasts.filter(x => x.id !== t.id); this.emit(); }, ms);
  }
  info(m: string){ this.show('info', m); }
  ok(m: string){ this.show('success', m); }
  warn(m: string){ this.show('warn', m); }
  err(m: string){ this.show('error', m, 5500); }
}


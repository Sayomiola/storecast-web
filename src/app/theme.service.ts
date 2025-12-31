import { Injectable } from '@angular/core';

export interface Item { id: string; name: string; category: string; qty: number; unit: string; days: number; }
export interface Budget { category: string; budget: number; actual: number; }
export interface Vendor { id: string; name: string; }
export interface Price { id: string; vendorId: string; itemId: string; unitPrice: number; currency: string; occurredAt: string; }
export interface Settings { currency: string; themeMode: 'system'|'light'|'dark'; lowDays: number; planPeriodDays: number; }
export interface AppState { items: Item[]; budgets: Budget[]; vendors: Vendor[]; prices: Price[]; settings: Settings; }

@Injectable({ providedIn: 'root' })
export class ThemeService {
  apply(mode: 'system'|'light'|'dark' = 'system') {
    const m = mode === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode;
    document.documentElement.setAttribute('data-coreui-theme', m);
    const sb = document.getElementById('sidebar');
    if (sb) {
      sb.classList.remove('sidebar-dark','sidebar-light');
      sb.classList.add(m === 'dark' ? 'sidebar-dark' : 'sidebar-light');
    }
  }
}


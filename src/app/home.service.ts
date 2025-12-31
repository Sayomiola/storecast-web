import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';

export interface Home { id: string; name: string; role?: string; address?: string; familySize?: number; incomeLevel?: string; }

const LS_HOMES = 'sc_homes';
const LS_HOME_CURRENT = 'sc_home_current';

@Injectable({ providedIn: 'root' })
export class HomeService {
  private _homes = new BehaviorSubject<Home[]>(this.loadHomesCache());
  private _current = new BehaviorSubject<string>(this.loadCurrentId());
  private _loaded = false;
  private _syncing = false;
  private _syncPromise: Promise<void> | null = null;

  readonly homes$ = this._homes.asObservable();
  readonly currentId$ = this._current.asObservable();

  constructor(private http: HttpClient, private auth: AuthService) {
    // Attempt initial sync if we already have credentials
    if (this.auth.isAuthenticated()) {
      this.syncFromServer();
    }
  }

  private loadHomesCache(): Home[] {
    try {
      const txt = localStorage.getItem(LS_HOMES);
      if (txt) return JSON.parse(txt);
    } catch {}
    return [];
  }

  private loadCurrentId(): string {
    try { return localStorage.getItem(LS_HOME_CURRENT) || this._homes.value[0]?.id || ''; } catch { return ''; }
  }

  private save() { try { localStorage.setItem(LS_HOMES, JSON.stringify(this._homes.value)); } catch {} }
  private saveCurrent(id: string) { try { localStorage.setItem(LS_HOME_CURRENT, id); } catch {} }
  private uid() { return Math.random().toString(36).slice(2, 10); }

  list(): Home[] { return this._homes.value; }
  currentId(): string { return this._current.value; }
  currentName(): string { return this._homes.value.find(h => h.id === this._current.value)?.name || ''; }

  /** Ensure we load homes once from the server after auth. */
  async ensureLoaded() {
    if (!this.auth.isAuthenticated()) return;
    if (this._loaded) return;
    if (this._syncing && this._syncPromise) { await this._syncPromise; return; }
    await this.syncFromServer();
  }

  /** Fetch homes for current user and reconcile local selection. */
  async syncFromServer() {
    if (this._syncing && this._syncPromise) return this._syncPromise;
    this._syncing = true;
    this._syncPromise = (async () => {
      try {
      const list = await this.http.get<any[]>(`${this.auth.api}/homes`, { headers: this.authz() }).toPromise();
      const homes: Home[] = (list || []).map(x => ({ id: String(x.id), name: String(x.name), role: x.role }));
      this._homes.next(homes);
      this.save();
      // Ensure current selection is valid
      let cur = this._current.value || this.loadCurrentId();
      if (!cur || !homes.some(h => h.id === cur)) {
        cur = homes[0]?.id || '';
        this._current.next(cur);
        this.saveCurrent(cur);
      }
      this._loaded = true;
    } catch {
      // Ignore errors (e.g., unauthenticated) during initial sync
    } finally {
      this._syncing = false;
      this._syncPromise = null;
    }
    })();
    return this._syncPromise;
  }

  switch(id: string) {
    if (!id) return;
    this._current.next(id); this.saveCurrent(id);
  }

  async add(name: string, extra?: { address?: string | { line1?: string; line2?: string; city?: string; state?: string; postalCode?: string; country?: string }; familySize?: number; incomeLevel?: string }) {
    const body: any = { name: name?.trim() || 'Untitled' };
    if (extra?.address) {
      if (typeof extra.address === 'string') {
        body.address = { line1: extra.address };
      } else {
        body.address = extra.address;
      }
    }
    if (extra?.familySize) body.familySize = extra.familySize;
    if (extra?.incomeLevel) body.incomeLevel = extra.incomeLevel;
    try {
      const res = await this.http.post<any>(`${this.auth.api}/homes`, body, { headers: this.authz() }).toPromise();
      const h: Home = { id: String(res?.id || this.uid()), name: String(res?.name || body.name), role: res?.role, address: undefined, familySize: res?.familySize, incomeLevel: res?.incomeLevel };
      this._homes.next([...this._homes.value, h]); this.save();
      if (!this._current.value) { this.switch(h.id); }
    } catch {
      // Fallback to local add if offline
      const h: Home = { id: this.uid(), name: body.name, address: body.address, familySize: body.familySize, incomeLevel: body.incomeLevel };
      this._homes.next([...this._homes.value, h]); this.save();
      if (!this._current.value) { this.switch(h.id); }
    }
  }

  async rename(id: string, name: string) {
    const nextName = name?.trim(); if (!nextName) return;
    try {
      await this.http.put(`${this.auth.api}/homes/${id}`, { name: nextName }, { headers: this.authz() }).toPromise();
    } catch {}
    const list = this._homes.value.map(h => h.id === id ? { ...h, name: nextName || h.name } : h);
    this._homes.next(list); this.save();
  }

  remove(id: string): boolean {
    const all = this._homes.value;
    if (all.length <= 1) return false;
    // Fire-and-forget server delete; UI updates optimistically
    this.http.delete(`${this.auth.api}/homes/${id}`, { headers: this.authz() }).toPromise().catch(() => {});
    const list = all.filter(h => h.id !== id);
    this._homes.next(list); this.save();
    if (this._current.value === id) {
      const fallback = list[0]?.id || '';
      this._current.next(fallback); this.saveCurrent(fallback);
    }
    return true;
  }

  private authz(): HttpHeaders {
    const t = this.auth.accessToken;
    return t ? new HttpHeaders({ 'Authorization': `Bearer ${t}` }) : new HttpHeaders();
  }
}

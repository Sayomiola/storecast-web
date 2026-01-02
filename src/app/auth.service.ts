import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

interface LoginResponse { userId: string; accessToken: string; refreshToken: string; }
interface RefreshResponse { accessToken: string; refreshToken: string; }
interface MeResponse { message?: string; email?: string; }
interface RegisterResponse { userId: string; accessToken: string; refreshToken: string; }

// Default to '/api' so Angular dev proxy can forward to the backend.
const API_BASE: string = (window as any).__apiBase || 'https://scast.aegistech.site/api';
const LS_ACCESS = 'sc_access_token';
const LS_REFRESH = 'sc_refresh_token';
const LS_USER = 'sc_user_id';
const LS_DEVICE = 'sc_device_id';

@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(private http: HttpClient, private router: Router) {
    if (!localStorage.getItem(LS_DEVICE)) {
      localStorage.setItem(LS_DEVICE, crypto.randomUUID());
    }
  }

  get api() { return API_BASE; }
  get deviceId() { return localStorage.getItem(LS_DEVICE)!; }
  get accessToken(): string | null { return localStorage.getItem(LS_ACCESS); }
  get refreshToken(): string | null { return localStorage.getItem(LS_REFRESH); }
  isAuthenticated(): boolean { return !!this.accessToken; }

  async login(email: string, password: string): Promise<boolean> {
    try {
      const res = await this.http.post<LoginResponse>(`${API_BASE}/auth/login`, { email, password, deviceId: this.deviceId }).toPromise();
      if (!res) return false;
      localStorage.setItem(LS_ACCESS, res.accessToken);
      localStorage.setItem(LS_REFRESH, res.refreshToken);
      localStorage.setItem(LS_USER, res.userId);
      // Derive email from JWT to avoid depending on /auth/me when not configured
      try {
        const payload = JSON.parse(atob(res.accessToken.split('.')[1] || ''));
        if (payload && payload.email) {
          localStorage.setItem('sc_user_email', String(payload.email));
        }
      } catch {}
      try {
        const me = await this.http.get<MeResponse>(`${API_BASE}/auth/me`).toPromise();
        if (me && (me as any).email) localStorage.setItem('sc_user_email', (me as any).email);
      } catch {}
      return true;
    } catch {
      return false;
    }
  }

  setSession(userId: string, accessToken: string, refreshToken: string): void {
    localStorage.setItem(LS_ACCESS, accessToken);
    localStorage.setItem(LS_REFRESH, refreshToken);
    localStorage.setItem(LS_USER, userId);
    try {
      const payload = JSON.parse(atob(accessToken.split('.')[1] || ''));
      if (payload && payload.email) localStorage.setItem('sc_user_email', String(payload.email));
    } catch {}
  }

  async register(email: string, password: string): Promise<boolean> {
    try {
      const res = await this.http.post<RegisterResponse>(`${API_BASE}/auth/register`, { email, password, deviceId: this.deviceId }).toPromise();
      if (!res) return false;
      this.setSession(res.userId, res.accessToken, res.refreshToken);
      return true;
    } catch { return false; }
  }

  async forgot(email: string): Promise<boolean> {
    try { await this.http.post(`${API_BASE}/auth/forgot`, { email }).toPromise(); return true; } catch { return false; }
  }

  async reset(email: string, code: string, newPassword: string): Promise<boolean> {
    try { await this.http.post(`${API_BASE}/auth/reset`, { email, code, newPassword }).toPromise(); return true; } catch { return false; }
  }

  async refresh(): Promise<boolean> {
    const rt = this.refreshToken; if (!rt) return false;
    try {
      const res = await this.http.post<RefreshResponse>(`${API_BASE}/auth/refresh`, { refreshToken: rt }).toPromise();
      if (!res) return false;
      localStorage.setItem(LS_ACCESS, res.accessToken);
      localStorage.setItem(LS_REFRESH, res.refreshToken);
      return true;
    } catch {
      this.logout(false);
      return false;
    }
  }

  async logout(server = true): Promise<void> {
    const dev = this.deviceId;
    const done = () => {
      localStorage.removeItem(LS_ACCESS);
      localStorage.removeItem(LS_REFRESH);
      localStorage.removeItem(LS_USER);
      this.router.navigateByUrl('/login');
    };
    try {
      if (server) {
        await this.http.post(`${API_BASE}/auth/logout`, { deviceId: dev }).toPromise();
      }
    } finally {
      done();
    }
  }
}


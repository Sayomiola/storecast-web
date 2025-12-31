import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { HomeService, Home } from './home.service';
import { ToastService, Toast } from './toast.service';
import { TelemetryService } from './telemetry.service';

@Component({
  selector: 'app-layout',
  standalone: false,
  templateUrl: './layout.html',
  styleUrl: './layout.scss'
})
export class Layout {
  isAuthRoute = false;
  userEmail: string | null = null;
  userInitial: string = '?';
  homes: Home[] = [];
  homeId: string = '';
  settingsOpen = true;
  toasts: Toast[] = [];
  isAdmin = false;
  isContributor = false;
  vendorReqsPending = 0;
  constructor(private router: Router, private auth: AuthService, public homesSvc: HomeService, private toast: ToastService, private http: HttpClient, private telemetry: TelemetryService) {
    this.update();
    this.router.events.subscribe(() => this.update());
    this.homesSvc.homes$.subscribe(h => { this.homes = h; this.computeRole(); });
    this.homesSvc.currentId$.subscribe(id => { this.homeId = id; this.computeRole(); });
    // Ensure server homes are loaded once after app boot/login
    this.homesSvc.ensureLoaded();
    // Toast overlay subscription
    this.toast.subscribe(t => this.toasts = t);
  }
  private update(){
    this.isAuthRoute = this.router.url.startsWith('/login') || this.router.url.startsWith('/join');
    try {
      // Add/remove body marker so CSS can offset content when sidebar is shown 
      document.body.classList.toggle('has-sidebar', !this.isAuthRoute);
    } catch {}
    // Light page telemetry for non-auth routes
    try { if (!this.isAuthRoute) this.telemetry.pageView(this.router.url); } catch {}
    try {
      this.userEmail = localStorage.getItem('sc_user_email');
      const e = this.userEmail || '';
      this.userInitial = e ? e.trim().charAt(0).toUpperCase() : '?';
    } catch {}
    // After each route change, try to ensure homes are loaded
    this.homesSvc.ensureLoaded();
  }
  private computeRole(){
    const cur = this.homes.find(h => h.id === this.homeId);
    const role = (cur?.role || '').toLowerCase();
    this.isAdmin = role === 'admin';
    this.isContributor = this.isAdmin || role === 'contributor';
    if (this.isAdmin) { this.loadVendorReqsPending(); }
  }
  onLogout(){ this.auth.logout(true); }
  onHomeChange(e: Event){ const id = (e.target as HTMLSelectElement).value; this.homesSvc.switch(id); }
  onHomeSelect(id: string){ this.homesSvc.switch(id); }
  toggleSettings(ev: Event){ ev.preventDefault(); this.settingsOpen = !this.settingsOpen; }

  private async loadVendorReqsPending(){
    try{
      const res: any = await this.http.get(`${this.auth.api}/vendors.requests?status=pending&page=1&pageSize=1`).toPromise();
      this.vendorReqsPending = Math.max(0, Number(res?.total||0));
    }catch{ this.vendorReqsPending = 0; }
  }
}

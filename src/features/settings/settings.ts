import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../app/auth.service';
import { HomeService } from '../../app/home.service';
import { ToastService } from '../../app/toast.service';

@Component({
  selector: 'app-settings',
  standalone: false,
  templateUrl: './settings.html',
  styleUrl: './settings.scss'
})
export class Settings implements OnInit {
  // Demo seed params
  months = 12;
  items = 40;
  vendors = 5;
  seeding = false;
  // Quick seed: copy last month budgets with uplift
  seedingBudgets = false;
  // Clean dataset for 2025
  seedingClean = false;
  // Admin maintenance state
  resetting = false;
  previewing = false;
  applying = false;
  commonPreview: any = null;
  // Counts UI state
  countsNow: any = null;
  countsPrev: any = null;
  countRows: { key: string; now: number; prev: number | null }[] = [];
  countsKeys: string[] = [];
  // Admin tabs and homes state
  adminTab: 'data' | 'homes' = 'data';
  homesList: any[] = [];
  homesIsAdmin = false;
  selectedHomeId: string = '';
  homeDetails: any = null;
  // edit form state for Homes tab
  editingHome = false;
  editForm: any = { name: '', familySize: null as any, incomeLevel: '', address: { line1: '', line2: '', city: '', state: '', postalCode: '', country: '' } };
  // homes-tab helpers
  copyInvite(i: any){
    try { navigator.clipboard.writeText(window.location.origin + '/join?token=' + i.token); this.toast.ok('Invite link copied'); }
    catch { this.toast.err('Copy failed'); }
  }
  async resendInvite(i: any){
    try{
      await this.http.post(`${this.api}/homes/${this.selectedHomeId}/invites/${encodeURIComponent(i.token)}/resend`, {}).toPromise();
      this.toast.ok('Invite resent');
    }catch{ this.toast.err('Resend failed'); }
  }

  constructor(private http: HttpClient, private auth: AuthService, private homes: HomeService, private toast: ToastService) {}

  get api(){ return this.auth.api; }
  get homeId(){ return this.homes.currentId(); }

  ngOnInit(){
    this.refreshCounts();
    this.loadHomes();
  }

  async refreshCounts(){
    try{
      this.countsNow = await this.http.get(`${this.api}/admin/db/counts`).toPromise();
      const keys = [
        'users','homes','memberships','categories','items','inventoryItems','usageLogs',
        'budgets','expenses','vendors','vendorPrices','vendorRequests','invites',
        'shareLinks','notificationOutbox','notificationDlq','analytics','fuelEntries',
        'itemForecastPrefs','listCheckmarks','refreshTokens','phoneOtps'
      ];
      this.countRows = keys.map(k => ({ key: k, now: Number(this.countsNow?.[k] ?? 0), prev: this.countsPrev ? Number(this.countsPrev?.[k] ?? 0) : null }));
    }catch{ /* silent */ }
    this.countsKeys = this.countRows.map(r => r.key);
  }

  async doResetWithCounts(){
    try{ this.countsPrev = await this.http.get(`${this.api}/admin/db/counts`).toPromise(); }
    catch{ this.countsPrev = this.countsNow; }
    await this.resetAndBootstrap();
    await this.refreshCounts();
  }

  async purgeSelectedTable(){
    try{
      const sel = (document.getElementById('selPurgeTable') as HTMLSelectElement)?.value;
      if(!sel){ this.toast.warn('Select a table to delete'); return; }
      if(!confirm(`Delete all rows in ${sel}? This cannot be undone.`)) return;
      await this.http.post(`${this.api}/admin/db/purge/${sel}`, {}).toPromise();
      this.toast.ok('Table purged');
      await this.refreshCounts();
    }catch{ this.toast.err('Purge failed'); }
  }

  setTab(tab: 'data'|'homes'){
    this.adminTab = tab;
    if(tab==='data') this.refreshCounts();
    if(tab==='homes') this.loadHomes();
  }

  async loadHomes(){
    try{
      const res: any = await this.http.get(`${this.api}/admin/homes`).toPromise();
      this.homesList = Array.isArray(res?.items) ? res.items : [];
      this.homesIsAdmin = !!res?.isAdmin;
      if(this.homesList.length && !this.selectedHomeId){ this.selectHome(this.homesList[0].id); }
    }catch{
      this.homesList = []; this.homesIsAdmin = false;
    }
  }

  async selectHome(id: string){
    this.selectedHomeId = id;
    await this.loadHomeDetails(id);
  }

  async loadHomeDetails(id: string){
    try{
      this.homeDetails = await this.http.get(`${this.api}/admin/homes/${id}/details`).toPromise();
    }catch{
      this.homeDetails = null;
    }
  }

  async beginHomeEdit(){
    if(!this.selectedHomeId) return;
    // Load full home including address
    try{
      const h: any = await this.http.get(`${this.api}/homes/${this.selectedHomeId}`).toPromise();
      this.editForm = {
        name: h?.name || this.homeDetails?.home?.name || '',
        familySize: h?.familySize ?? this.homeDetails?.home?.familySize ?? null,
        incomeLevel: h?.incomeLevel ?? this.homeDetails?.home?.incomeLevel ?? '',
        address: {
          line1: h?.address?.line1 || '',
          line2: h?.address?.line2 || '',
          city: h?.address?.city || '',
          state: h?.address?.state || '',
          postalCode: h?.address?.postalCode || '',
          country: h?.address?.country || ''
        }
      };
      this.editingHome = true;
    }catch{ this.toast.err('Failed to load home for edit'); }
  }

  cancelHomeEdit(){ this.editingHome = false; }

  async saveHomeEdit(){
    if(!this.selectedHomeId) return;
    const body: any = {
      name: (this.editForm?.name||'').trim() || this.homeDetails?.home?.name || 'Untitled',
      familySize: this.editForm?.familySize ?? null,
      incomeLevel: this.editForm?.incomeLevel ?? null,
      address: this.editForm?.address || null
    };
    try{
      await this.http.put(`${this.api}/homes/${this.selectedHomeId}`, body).toPromise();
      this.toast.ok('Home updated');
      this.editingHome = false;
      await this.loadHomeDetails(this.selectedHomeId);
    }catch{ this.toast.err('Update failed'); }
  }

  async seedDemo(){
    if(this.seeding) return;
    const hid = this.homeId; if(!hid){ this.toast.err('Select a home first'); return; }
    if(!confirm('Generate demo data for the current home? This will add synthetic items, vendors, budgets and expenses.')) return;
    this.seeding = true;
    try{
      const url = `${this.api}/homes/${hid}/seed/demo?months=${this.months}&items=${this.items}&vendors=${this.vendors}`;
      await this.http.post(url, {}).toPromise();
      this.toast.ok('Demo data generated');
    } catch {
      this.toast.err('Seeding failed. Ensure EnableSeed=true on the API and you are an Admin.');
    } finally {
      this.seeding = false;
    }
  }

  async seedBudgetsFromLastMonth(upliftPercent: number = 10){
    if(this.seedingBudgets) return;
    const hid = this.homeId; if(!hid){ this.toast.err('Select a home first'); return; }
    this.seedingBudgets = true;
    try{
      // figure current year/month from dashboard-like call, then pull previous month budgets
      const stats: any = await this.http.get(`${this.api}/homes/${hid}/stats`).toPromise();
      const b = stats?.budget || {};
      const year = Number(b?.year) || new Date().getUTCFullYear();
      const month = Number(b?.month) || (new Date().getUTCMonth()+1);
      const prev = this.prevYearMonth(year, month);
      const prevRows: any[] = await this.http.get<any[]>(`${this.api}/homes/${hid}/budgets/${prev.year}/${prev.month}`).toPromise() as any[] || [];
      if(!prevRows || prevRows.length===0){ this.toast.warn('No previous month budgets to seed from'); return; }
      const uplift = Math.max(0, upliftPercent)/100;
      const body = { budgets: prevRows.map(r => ({ categoryId: r.categoryId, amount: Math.round(Number(r.budget||0) * (1+uplift)) })) } as any;
      await this.http.put(`${this.api}/homes/${hid}/budgets/${year}/${month}`, body).toPromise();
      this.toast.ok('Budgets seeded from last month');
    } catch {
      this.toast.err('Budget seeding failed');
    } finally {
      this.seedingBudgets = false;
    }
  }

  private prevYearMonth(y: number, m: number){ m--; if(m<1){ m=12; y--; } return { year: y, month: m }; }

  async seedClean2025(){
    if(this.seedingClean) return;
    const hid = this.homeId; if(!hid){ this.toast.err('Select a home first'); return; }
    if(!confirm('This will purge budgets/expenses and recreate 2025 with 5 clean categories and 5 items each. Continue?')) return;
    this.seedingClean = true;
    try{
      const url = `${this.api}/homes/${hid}/seed/clean-2025?categories=5&itemsPerCategory=5&year=2025&purgeAllForHome=true&purgeStructures=true`;
      await this.http.post(url, {}).toPromise();
      this.toast.ok('Clean 2025 dataset created');
    } catch {
      this.toast.err('Clean 2025 seeding failed');
    } finally {
      this.seedingClean = false;
    }
  }

  // Admin: Reset DB and bootstrap System Admin + default home
  async resetAndBootstrap(){
    if(this.resetting) return;
    if(!confirm('This will purge ALL data and bootstrap a base admin + default home. Continue?')) return;
    this.resetting = true;
    try{
      const res: any = await this.http.post(`${this.api}/admin/reset/bootstrap`, {}).toPromise();
      this.toast.ok('Database reset. Admin bootstrapped.');
      console.log('bootstrap', res);
    }catch{ this.toast.err('Reset/bootstrap failed'); }
    finally{ this.resetting = false; }
  }

  // Admin: preview and apply common data (categories/items)
  async previewCommon(){
    if(this.previewing) return;
    this.previewing = true;
    try{ this.commonPreview = await this.http.post(`${this.api}/admin/common/preview`, {}).toPromise(); }
    catch{ this.toast.err('Preview failed'); }
    finally{ this.previewing = false; }
  }

  async applyCommon(){
    if(this.applying || !this.commonPreview) return;
    this.applying = true;
    try{ await this.http.post(`${this.api}/admin/common/apply`, this.commonPreview).toPromise(); this.toast.ok('Common data applied'); }
    catch{ this.toast.err('Apply failed'); }
    finally{ this.applying = false; }
  }

  async sendTestEmail(){
    const to = prompt('Send test email to:','storecast_admin@yopmail.com');
    if(!to) return;
    try{
      await this.http.post(`${this.api}/admin/email/test?to=${encodeURIComponent(to)}`, {}).toPromise();
      this.toast.ok('Test email sent');
    }catch{ this.toast.err('Test email failed'); }
  }
}

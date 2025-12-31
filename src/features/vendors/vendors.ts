import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../app/auth.service';
import { HomeService } from '../../app/home.service';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '../../app/toast.service';
import { TelemetryService } from '../../app/telemetry.service';

@Component({
  selector: 'app-vendors',
  standalone: false,
  templateUrl: './vendors.html',
  styleUrl: './vendors.scss'
})
export class Vendors {
  vendors: any[] = [];
  total = 0;
  q = '';
  page = 1; pageSize = 10;
  sort = 'name'; order: 'asc'|'desc' = 'asc';
  name = ''; address=''; phone=''; apiUrl=''; externalId=''; contactName=''; contactEmail=''; contactPhone=''; notes='';
  isAdmin = false;
  private lastQuery = '';
  private telemetry = inject(TelemetryService);

  constructor(private http: HttpClient, private auth: AuthService, private toast: ToastService, private homes: HomeService, private route: ActivatedRoute, private router: Router){ this.initFromQuery(); this.computeRole(); this.homes.homes$?.subscribe(()=>this.computeRole()); this.homes.currentId$?.subscribe(()=>this.computeRole()); this.load(); }
  get api(){ return this.auth.api; }
  async load(){
    const p = new URLSearchParams(); if(this.q) p.set('q', this.q); p.set('page', String(this.page)); p.set('pageSize', String(this.pageSize)); p.set('sort', this.sort); p.set('order', this.order);
    const qs = p.toString(); if(qs !== this.lastQuery){ this.lastQuery = qs; this.updateQuery(qs); }
    const res: any = await this.http.get(`${this.api}/vendors.all?${qs}`).toPromise().catch(()=>null);
    this.vendors = res?.items || []; this.total = res?.total || 0;
    try{ if(!res) this.telemetry.event('vendors_load_error', { qs }); else this.telemetry.event('vendors_loaded', { total: this.total, page: this.page, pageSize: this.pageSize, sort: this.sort, order: this.order, q: this.q||null }); }catch{}
  }
  async add(){
    if(!this.name.trim()) return;
    const body = { name: this.name.trim(), address: this.address||null, phone: this.phone||null, apiUrl: this.apiUrl||null, externalId: this.externalId||null, contactName: this.contactName||null, contactEmail: this.contactEmail||null, contactPhone: this.contactPhone||null, notes: this.notes||null };
    try{ await this.http.post(`${this.api}/vendors`, body).toPromise(); this.resetForm(); this.load(); }
    catch{ this.toast.err('Add failed'); }
  }
  async request(){
    if(!this.name.trim()) return;
    const body = { homeId: this.homes.currentId(), name: this.name.trim(), address: this.address||null, phone: this.phone||null, apiUrl: this.apiUrl||null, externalId: this.externalId||null, contactName: this.contactName||null, contactEmail: this.contactEmail||null, contactPhone: this.contactPhone||null, notes: this.notes||null };
    try{ await this.http.post(`${this.api}/vendors.request`, body).toPromise(); this.toast.ok('Request sent'); this.resetForm(); }
    catch{ this.toast.err('Request failed'); }
  }
  resetForm(){ this.name=''; this.address=''; this.phone=''; this.apiUrl=''; this.externalId=''; this.contactName=''; this.contactEmail=''; this.contactPhone=''; this.notes=''; }
  async remove(v: any){ if(!confirm(`Delete vendor ${v.name}?`)) return; try{ await this.http.delete(`${this.api}/vendors/${v.id}`).toPromise(); this.load(); } catch{ this.toast.err('Delete failed'); } }
  prev(){ if(this.page>1){ this.page--; this.load(); } }
  next(){ if(this.page*this.pageSize < this.total){ this.page++; this.load(); } }
  sortBy(col: string){ if(this.sort===col){ this.order = this.order==='asc'?'desc':'asc'; } else { this.sort=col; this.order='asc'; } this.page=1; this.load(); }
  caret(col: string){ return this.sort===col ? (this.order==='asc' ? '▲' : '▼') : ''; }
  private computeRole(){ try{ const cur = this.homes.list().find(h => h.id === this.homes.currentId()); const role = (cur?.role||'').toLowerCase(); this.isAdmin = role==='admin'; } catch { this.isAdmin=false; } }
  private initFromQuery(){ const qp = this.route.snapshot.queryParamMap; this.q = qp.get('q') || ''; const p = parseInt(qp.get('page')||''); this.page = isNaN(p)||p<1?1:p; const ps = parseInt(qp.get('pageSize')||''); this.pageSize = isNaN(ps)||ps<1?10:ps; this.sort = qp.get('sort')||'name'; const ord=(qp.get('order')||'asc').toLowerCase(); this.order = (ord==='asc'||ord==='desc')? ord as any : 'asc'; this.lastQuery = this.buildQuery(); }
  private buildQuery(){ const p = new URLSearchParams(); if(this.q) p.set('q', this.q); p.set('page', String(this.page)); p.set('pageSize', String(this.pageSize)); p.set('sort', this.sort); p.set('order', this.order); return p.toString(); }
  private updateQuery(qs: string){ const params: any = {}; for(const [k,v] of new URLSearchParams(qs) as any) params[k]=v; this.router.navigate([], { relativeTo: this.route, queryParams: params, replaceUrl: true }); }
}

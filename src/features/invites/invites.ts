import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../app/auth.service';
import { HomeService } from '../../app/home.service';
import { ToastService } from '../../app/toast.service';
import { TelemetryService } from '../../app/telemetry.service';

interface Invite { token: string; email: string; role: string; expiresAt?: string; createdAt: string; acceptedAt?: string; revokedAt?: string; status?: string; }

@Component({
  selector: 'app-invites',
  templateUrl: './invites.html',
  styleUrl: './invites.scss',
  standalone: false
})
export class Invites {
  email = '';
  role = 'Viewer';
  loading = false;
  all: Invite[] = [];
  total = 0;
  // table state
  q = '';
  roleFilter = '';
  statusFilter = '';
  page = 1;
  pageSize = 10;
  sort: string = 'createdAt';
  order: 'asc' | 'desc' = 'desc';
  private lastQuery = '';
  constructor(private http: HttpClient, private auth: AuthService, private homes: HomeService, private toast: ToastService, private route: ActivatedRoute, private router: Router, private telemetry: TelemetryService){ this.initFromQuery(); this.load(); }

  get api(){ return this.auth.api; }
  get homeId(){ return this.homes.currentId(); }

  async load(){
    if(!this.homeId) return;
    try { await this.loadServer(); }
    catch { this.toast.err('Failed to load invites'); }
  }
  async loadServer(){
    const qs = this.buildQuery();
    if (qs !== this.lastQuery) { this.lastQuery = qs; this.updateQuery(qs); }
    const res: any = await this.http.get(`${this.api}/homes/${this.homeId}/invites/all?${qs}`).toPromise();
    this.all = res?.items || [];
    this.total = res?.total || 0;
    try{ this.telemetry.event('invites_loaded', { total: this.total, page: this.page, pageSize: this.pageSize, q: this.q||null, role: this.roleFilter||null, status: this.statusFilter||null, sort: this.sort, order: this.order }); }catch{}
  }
  async send(){
    if(!this.email.trim()) return;
    this.loading = true;
    try { await this.http.post(`${this.api}/homes/${this.homeId}/invites`, { email: this.email.trim(), role: this.role }).toPromise(); this.toast.ok('Invite sent'); try{ this.telemetry.event('invite_sent', { email: this.email.trim(), role: this.role }); }catch{} this.email=''; await this.loadServer(); }
    catch { this.toast.err('Failed to send invite'); }
    finally { this.loading = false; }
  }
  async revoke(i: Invite){
    if(!confirm(`Revoke invite for ${i.email}?`)) return;
    try{ await this.http.delete(`${this.api}/homes/${this.homeId}/invites/${i.token}`).toPromise(); this.toast.ok('Invite revoked'); await this.loadServer(); }
    catch{ this.toast.err('Failed to revoke invite'); }
  }
  async resend(i: Invite){
    try{
      await this.http.post(`${this.api}/homes/${this.homeId}/invites/${encodeURIComponent(i.token)}/resend`, {}).toPromise();
      this.toast.ok('Invite resent');
      await this.loadServer();
    }catch{ this.toast.err('Failed to resend'); }
  }
  async copy(i: Invite){
    try {
      await navigator.clipboard.writeText(window.location.origin + '/join?token=' + i.token);
      this.toast.ok('Invite link copied');
    } catch {
      this.toast.err('Copy failed');
    }
  }

  get filteredAll(): Invite[] {
    const q = this.q.trim().toLowerCase();
    let arr = this.all;
    if (q) arr = arr.filter(i => (i.email||'').toLowerCase().includes(q));
    if (this.roleFilter) arr = arr.filter(i => (i.role||'').toLowerCase() === this.roleFilter.toLowerCase());
    if (this.statusFilter) arr = arr.filter(i => (i.status||'').toLowerCase() === this.statusFilter.toLowerCase());
    return arr;
  }
  get paged(): Invite[] { return this.all; }
  prev(){ if(this.page>1){ this.page--; this.loadServer(); } }
  next(){ if(this.page*this.pageSize < this.total){ this.page++; this.loadServer(); } }
  sortBy(col: string){
    const norm = col;
    if (this.sort === norm) { this.order = this.order === 'asc' ? 'desc' : 'asc'; }
    else { this.sort = norm; this.order = 'desc'; }
    this.page = 1; this.loadServer();
  }
  caret(col: string): string { return this.sort === col ? (this.order === 'asc' ? '▲' : '▼') : ''; }

  private buildQuery(): string {
    const p = new URLSearchParams();
    if (this.q) p.set('q', this.q);
    if (this.roleFilter) p.set('role', this.roleFilter);
    if (this.statusFilter) p.set('status', this.statusFilter);
    p.set('page', String(this.page));
    p.set('pageSize', String(this.pageSize));
    if (this.sort) p.set('sort', this.sort);
    if (this.order) p.set('order', this.order);
    return p.toString();
  }
  private updateQuery(qs: string){
    const params: any = {};
    for (const [k,v] of new URLSearchParams(qs) as any) params[k]=v;
    this.router.navigate([], { relativeTo: this.route, queryParams: params, replaceUrl: true });
  }
  private initFromQuery(){
    const qp = this.route.snapshot.queryParamMap;
    this.q = qp.get('q') || '';
    this.roleFilter = qp.get('role') || '';
    this.statusFilter = qp.get('status') || '';
    const p = parseInt(qp.get('page')||''); this.page = isNaN(p) || p<1 ? 1 : p;
    const ps = parseInt(qp.get('pageSize')||''); this.pageSize = isNaN(ps) || ps<1 ? 10 : ps;
    this.sort = qp.get('sort') || 'createdAt';
    const ord = (qp.get('order')||'desc').toLowerCase(); this.order = (ord==='asc'||ord==='desc') ? ord as any : 'desc';
    this.lastQuery = this.buildQuery();
  }
}

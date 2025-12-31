import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../app/auth.service';
import { ToastService } from '../../app/toast.service';
import { TelemetryService } from '../../app/telemetry.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-vendor-requests',
  standalone: false,
  templateUrl: './vendor-requests.html'
})
export class VendorRequests {
  q = '';
  status = '';
  page = 1; pageSize = 10; total = 0;
  sort = 'createdAt'; order: 'asc'|'desc' = 'desc';
  items: any[] = [];
  private lastQuery = '';
  constructor(private http: HttpClient, private auth: AuthService, private toast: ToastService, private route: ActivatedRoute, private router: Router, private telemetry: TelemetryService){
    this.initFromQuery();
    this.load();
  }
  get api(){ return this.auth.api; }
  async load(){
    const p = new URLSearchParams(); if(this.q) p.set('q', this.q); if(this.status) p.set('status', this.status);
    p.set('page', String(this.page)); p.set('pageSize', String(this.pageSize)); p.set('sort', this.sort); p.set('order', this.order);
    const qs = p.toString(); if(qs!==this.lastQuery){ this.lastQuery=qs; this.updateQuery(qs); }
    try{ const res: any = await this.http.get(`${this.api}/vendors.requests?${qs}`).toPromise(); this.items = res?.items || []; this.total = res?.total || 0; try{ this.telemetry.event('vendor_requests_loaded', { total: this.total, page: this.page, pageSize: this.pageSize, q: this.q||null, status: this.status||null, sort: this.sort, order: this.order }); }catch{} } 
    catch{ this.toast.err('Load failed'); }
  }
  prev(){ if(this.page>1){ this.page--; this.load(); } }
  next(){ if(this.page*this.pageSize < this.total){ this.page++; this.load(); } }
  sortBy(col: string){ if(this.sort===col){ this.order = this.order==='asc'?'desc':'asc'; } else { this.sort=col; this.order='desc'; } this.page=1; this.load(); }
  caret(col: string){ return this.sort===col ? (this.order==='asc' ? '▲' : '▼') : ''; }
  async approve(r: any){ try{ await this.http.post(`${this.api}/vendors.request/${r.id}/approve`, {}).toPromise(); this.toast.ok('Request approved'); try{ this.telemetry.event('vendor_request_approved', { id: r.id }); }catch{} this.load(); } catch { this.toast.err('Approve failed'); } }
  async reject(r: any){ try{ await this.http.post(`${this.api}/vendors.request/${r.id}/reject`, {}).toPromise(); this.toast.ok('Request rejected'); try{ this.telemetry.event('vendor_request_rejected', { id: r.id }); }catch{} this.load(); } catch { this.toast.err('Reject failed'); } }

  private updateQuery(qs: string){
    const params: any = {}; for(const [k,v] of new URLSearchParams(qs) as any) params[k]=v;
    this.router.navigate([], { relativeTo: this.route, queryParams: params, replaceUrl: true });
  }
  private initFromQuery(){
    const qp = this.route.snapshot.queryParamMap;
    this.q = qp.get('q') || '';
    this.status = qp.get('status') || '';
    const p = parseInt(qp.get('page')||''); this.page = isNaN(p)||p<1?1:p;
    const ps = parseInt(qp.get('pageSize')||''); this.pageSize = isNaN(ps)||ps<1?10:ps;
    this.sort = qp.get('sort') || 'createdAt';
    const ord=(qp.get('order')||'desc').toLowerCase(); this.order = (ord==='asc'||ord==='desc')? ord as any : 'desc';
    this.lastQuery = this.buildQuery();
  }
  private buildQuery(): string {
    const p = new URLSearchParams(); if(this.q) p.set('q', this.q); if(this.status) p.set('status', this.status);
    p.set('page', String(this.page)); p.set('pageSize', String(this.pageSize)); p.set('sort', this.sort); p.set('order', this.order);
    return p.toString();
  }
}

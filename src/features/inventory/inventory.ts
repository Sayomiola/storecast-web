import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../app/auth.service';
import { HomeService } from '../../app/home.service';
import { ToastService } from '../../app/toast.service';
import { TelemetryService } from '../../app/telemetry.service';

@Component({
  selector: 'app-inventory',
  standalone: false,
  templateUrl: './inventory.html',
  styleUrl: './inventory.scss'
})
export class Inventory {
  items: any[] = [];
  total = 0;
  q = '';
  page = 1;
  pageSize = 10;
  sort = 'name';
  order: 'asc'|'desc' = 'asc';
  editing: any|null = null;
  categories: { id: string; name: string }[] = [];
  categoryId: string = '';
  status: '' | 'low' | 'soon' = '';
  private lastQuery = '';
  isContributor = false;
  // Add-item modal state
  showAdd = false;
  itemSearch = '';
  itemResults: any[] = [];
  selectedItem: any|null = null;
  addQty = 1;
  addBulkSize: number|null = null;

  constructor(private http: HttpClient, private auth: AuthService, private homes: HomeService, private toast: ToastService, private telemetry: TelemetryService){ this.initFromQuery(); this.loadCategories(); this.homes.currentId$?.subscribe(()=>this.load()); this.homes.homes$?.subscribe(()=>this.computeRole()); this.computeRole(); this.load(); }

  get api(){ return this.auth.api; }
  get homeId(){ return this.homes.currentId(); }
  get exportUrl(){
    const p = new URLSearchParams();
    if (this.q) p.set('search', this.q);
    if (this.categoryId) p.set('categoryId', this.categoryId);
    return `${this.api}/homes/${this.homeId}/inventory/export.csv?${p.toString()}`;
  }

  async load(){
    const p = new URLSearchParams();
    if (this.q) p.set('q', this.q);
    if (this.categoryId) p.set('categoryId', this.categoryId);
    if (this.status) p.set('status', this.status);
    // always request computed status for row highlighting
    p.set('includeStatus','1');
    p.set('page', String(this.page)); p.set('pageSize', String(this.pageSize));
    p.set('sort', this.sort); p.set('order', this.order);
    const qs = p.toString();
    if (qs !== this.lastQuery) { this.lastQuery = qs; try{ history.replaceState(null, '', location.pathname + '?' + qs); } catch {} }
    try {
      const res: any = await this.http.get(`${this.api}/homes/${this.homeId}/inventory?${qs}`).toPromise();
      // The backend returns a simple array; wrap for now
      const arr = Array.isArray(res) ? res : (res?.items || []);
      this.items = arr; this.total = (res?.total ?? arr.length ?? 0);
    } catch { this.toast.err('Failed to load inventory'); }
  }

  edit(it: any){ this.editing = { ...it }; }
  cancel(){ this.editing = null; }
  async save(){
    if(!this.editing) return;
    const it = this.editing;
    const qty = Number(it.quantity);
    const bulk = it.bulkSize === null || it.bulkSize === undefined || it.bulkSize === '' ? null : Number(it.bulkSize);
    const qtyOk = !isNaN(qty) && qty >= 0;
    const bulkOk = bulk === null || (!isNaN(bulk) && bulk >= 0);
    if (!qtyOk || !bulkOk){ this.toast.err('Please enter valid non-negative numbers'); return; }
    this.editing = null;
    try{
      await this.http.put(`${this.api}/homes/${this.homeId}/inventory/${it.id}`, { quantity: qty, bulkSize: bulk }).toPromise();
      this.toast.ok('Saved'); this.load();
    }
    catch{ this.toast.err('Save failed'); }
  }
  isEditValid(){ if(!this.editing) return false; const q = Number(this.editing.quantity); const b = this.editing.bulkSize; const bnum = b===null||b===undefined||b===''? null : Number(b); return !isNaN(q) && q>=0 && (bnum===null || (!isNaN(bnum) && bnum>=0)); }
  prev(){ if(this.page>1){ this.page--; this.load(); } }
  next(){ if(this.page*this.pageSize < this.total){ this.page++; this.load(); } }
  sortBy(col: string){ if(this.sort===col){ this.order = this.order==='asc'?'desc':'asc'; } else { this.sort=col; this.order='asc'; } this.page=1; this.load(); }
  caret(col: string){ return this.sort===col ? (this.order==='asc' ? '▲' : '▼') : ''; }
  async loadCategories(){
    try{ const list: any[] = await this.http.get<any[]>(`${this.api}/categories`).toPromise() || []; this.categories = list.map(x => ({ id: String(x.id), name: String(x.name) })); }
    catch{}
  }
  private initFromQuery(){
    try {
      const qp = new URLSearchParams(location.search);
      this.q = qp.get('q') || '';
      this.categoryId = qp.get('categoryId') || '';
      const st = (qp.get('filter') || qp.get('status') || '').toLowerCase();
      if (st==='low' || st==='soon') this.status = st as any;
      const p = parseInt(qp.get('page') || ''); this.page = isNaN(p) || p<1 ? 1 : p;
      const ps = parseInt(qp.get('pageSize') || ''); this.pageSize = isNaN(ps) || ps<1 ? 10 : ps;
      this.sort = qp.get('sort') || 'name'; const ord = (qp.get('order')||'asc').toLowerCase(); this.order = (ord==='asc'||ord==='desc') ? ord as any : 'asc';
      this.lastQuery = qp.toString();
    } catch {}
  }
  private computeRole(){
    try{
      const curId = this.homes.currentId(); const h = this.homes.list().find(x => x.id === curId);
      const role = (h?.role||'').toLowerCase(); this.isContributor = role==='admin' || role==='contributor';
    } catch { this.isContributor = false; }
  }
  async onImport(ev: Event){
    const input = ev.target as HTMLInputElement; const file = input.files?.[0]; if(!file) return;
    const form = new FormData(); form.append('file', file);
    try{
      const res: any = await this.http.post(`${this.api}/homes/${this.homeId}/inventory/import.csv`, form).toPromise();
      if (res && (res.imported!==undefined || res.updated!==undefined || res.skipped!==undefined))
        this.toast.ok(`Import: ${res.imported||0} new, ${res.updated||0} updated, ${res.skipped||0} skipped`);
      else this.toast.ok('Import complete');
      try{ this.telemetry.event('inventory_import', { imported: res?.imported, updated: res?.updated, skipped: res?.skipped }); }catch{}
      this.load();
    }
    catch(err: any){
      const msg = (err && err.error && err.error.error) ? String(err.error.error) : 'Import failed';
      this.toast.err(msg);
    }
    finally{ input.value = ''; }
  }

  // Create flow
  openAdd(){ this.resetAdd(); this.showAdd = true; this.searchItems(); }
  closeAdd(){ this.showAdd = false; }
  resetAdd(){ this.itemSearch=''; this.itemResults=[]; this.selectedItem=null; this.addQty=1; this.addBulkSize=null; }
  async searchItems(){
    try{
      const p = new URLSearchParams();
      if(this.itemSearch) p.set('search', this.itemSearch);
      if(this.categoryId) p.set('categoryId', this.categoryId);
      const res: any[] = await this.http.get<any[]>(`${this.api}/items?${p.toString()}`).toPromise() || [];
      this.itemResults = res;
    }catch{ this.itemResults = []; }
  }
  selectItem(it: any){ this.selectedItem = it; }
  async addItem(){
    if(!this.selectedItem) return;
    const body = { itemId: this.selectedItem.id, quantity: Math.max(0, +this.addQty||0), bulkSize: this.addBulkSize ?? undefined } as any;
    try{
      await this.http.post(`${this.api}/homes/${this.homeId}/inventory`, body).toPromise();
      try{ this.telemetry.event('inventory_add', { itemId: this.selectedItem.id, qty: this.addQty }); }catch{}
      this.toast.ok('Item added');
      this.closeAdd();
      this.load();
    }catch{ this.toast.err('Add failed'); }
  }

  trackExport(){
    try { this.telemetry.event('inventory_export', { q: this.q, categoryId: this.categoryId || null, status: this.status || null, sort: this.sort, order: this.order, pageSize: this.pageSize }); } catch {}
    return true;
  }
  trackFilter(){ try{ this.telemetry.event('inventory_filter', { status: this.status||'all', categoryId: this.categoryId||null, q: this.q||null }); }catch{} }
}

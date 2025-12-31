import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../app/auth.service';
import { HomeService } from '../../app/home.service';
import { ToastService } from '../../app/toast.service';

@Component({
  selector: 'app-budgets',
  standalone: false,
  templateUrl: './budgets.html',
  styleUrl: './budgets.scss'
})
export class Budgets {
  rows: any[] = [];
  loading = false;
  year: number;
  month: number; // 1-12
  totalBudget = 0;
  totalSpend = 0;
  // Empty-month hint: preview of previous month budgets
  emptyHint = false;
  prevPreview: any[] = [];

  constructor(private http: HttpClient, private auth: AuthService, private homes: HomeService, private toast: ToastService){
    const now = new Date();
    this.year = now.getFullYear();
    this.month = now.getMonth() + 1; // 1..12
    this.homes.currentId$?.subscribe(()=> this.load());
    this.load();
  }

  get api(){ return this.auth.api; }
  get homeId(){ return this.homes.currentId(); }

  async load(){
    if (!this.homeId) return;
    this.loading = true;
    try{
      const url = `${this.api}/homes/${this.homeId}/budgets/${this.year}/${this.month}`;
      const res: any = await this.http.get(url).toPromise();
      const list = Array.isArray(res) ? res : (res?.items || []);
      this.rows = list.map((r: any) => {
        const cid = r.categoryId ?? r.category_id ?? r.categoryID ?? r.cid;
        const raw = (r.category || r.categoryName || r.name || 'Uncategorized');
        const norm = (String(raw||'').trim().toLowerCase());
        const label = (norm === 'invalid category' || norm === 'invalid') ? 'Uncategorized' : String(raw);
        return {
        categoryId: cid,
        category: label,
        budget: Number(r.budget || 0),
        spend: Number(r.spend || 0),
        variance: Number(r.variance ?? (Number(r.budget||0) - Number(r.spend||0))),
        percent: r.percent ?? (Number(r.budget) > 0 ? Number(r.spend) / Number(r.budget) : null)
      }});
      this.computeTotals();
      // If empty month (no rows or all zero values), fetch previous month preview
      const isEmpty = (this.rows.length === 0) || this.rows.every(r => Number(r.budget||0) === 0 && Number(r.spend||0) === 0);
      if (isEmpty) { await this.loadPrevPreview(); }
      else { this.emptyHint = false; this.prevPreview = []; }
    } catch {
      this.rows = [];
      this.totalBudget = this.totalSpend = 0;
      this.toast.err('Failed to load budgets');
    } finally {
      this.loading = false;
    }
  }

  async save(){
    if (!this.homeId) return;
    const body = { budgets: this.rows.map(r => ({ categoryId: r.categoryId, amount: Number(r.budget||0) })) } as any;
    try{
      await this.http.put(`${this.api}/homes/${this.homeId}/budgets/${this.year}/${this.month}`, body).toPromise();
      this.toast.ok('Budgets saved');
      await this.load();
    } catch { this.toast.err('Save failed'); }
  }

  async copyLastMonth(){
    const prev = this.prevYearMonth();
    try{
      const res: any = await this.http.get(`${this.api}/homes/${this.homeId}/budgets/${prev.year}/${prev.month}`).toPromise();
      const list = Array.isArray(res) ? res : (res?.items || []);
      const map = new Map<string, number>();
      for (const r of list) map.set(String(r.categoryId), Number(r.budget||0));
      if (this.rows.length === 0) {
        this.rows = list.map((r: any) => {
          const cid = r.categoryId ?? r.category_id ?? r.categoryID ?? r.cid;
          const raw = (r.category || r.categoryName || r.name || 'Uncategorized');
          const norm = (String(raw||'').trim().toLowerCase());
          const label = (norm === 'invalid category' || norm === 'invalid') ? 'Uncategorized' : String(raw);
          return {
          categoryId: cid,
          category: label,
          budget: Number(r.budget||0),
          spend: Number(r.spend||0),
          variance: Number(r.variance ?? (Number(r.budget||0) - Number(r.spend||0))),
          percent: r.percent ?? (Number(r.budget)>0 ? Number(r.spend)/Number(r.budget) : null)
        }});
      } else {
        this.rows = this.rows.map(r => ({ ...r, budget: map.get(String(r.categoryId)) ?? r.budget }));
      }
      this.computeTotals();
      this.toast.ok('Copied last month budgets (not saved)');
    } catch { this.toast.err('Copy failed'); }
  }

  private async loadPrevPreview(){
    const prev = this.prevYearMonth();
    try{
      const res: any = await this.http.get(`${this.api}/homes/${this.homeId}/budgets/${prev.year}/${prev.month}`).toPromise();
      const list = Array.isArray(res) ? res : (res?.items || []);
      this.prevPreview = list || [];
      this.emptyHint = this.prevPreview.length > 0;
    } catch {
      this.prevPreview = []; this.emptyHint = false;
    }
  }

  applyPrevBudgets(save = false){
    if (!this.prevPreview || this.prevPreview.length === 0) return;
    const map = new Map<string, any>(this.prevPreview.map((r: any) => [String(r.categoryId), r]));
    if (this.rows.length === 0) {
      this.rows = this.prevPreview.map((r: any) => {
        const cid = r.categoryId ?? r.category_id ?? r.categoryID ?? r.cid;
        const raw = (r.category || r.categoryName || r.name || 'Uncategorized');
        const norm = (String(raw||'').trim().toLowerCase());
        const label = (norm === 'invalid category' || norm === 'invalid') ? 'Uncategorized' : String(raw);
        return {
        categoryId: cid,
        category: label,
        budget: Number(r.budget||0),
        spend: Number(r.spend||0),
        variance: Number(r.variance ?? (Number(r.budget||0) - Number(r.spend||0))),
        percent: r.percent ?? (Number(r.budget)>0 ? Number(r.spend)/Number(r.budget) : null)
      }});
    } else {
      this.rows = this.rows.map(r => ({ ...r, budget: Number(map.get(String(r.categoryId))?.budget || r.budget || 0) }));
    }
    this.computeTotals();
    this.emptyHint = false;
    if (save) this.save();
  }

  onBudgetChange(){ this.computeTotals(); }
  private computeTotals(){ this.totalBudget = this.rows.reduce((s, r) => s + Number(r.budget||0), 0); this.totalSpend = this.rows.reduce((s, r) => s + Number(r.spend||0), 0); }
  setMonthFromPicker(val: string){ if (!val) return; const [y,m]=val.split('-'); const ny=+y, nm=+m; if(!isNaN(ny)&&!isNaN(nm)){ this.year=ny; this.month=nm; this.load(); } }
  monthValue(): string { const m = this.month.toString().padStart(2,'0'); return `${this.year}-${m}`; }
  private prevYearMonth(){ let y=this.year, m=this.month-1; if(m<1){ m=12; y--; } return { year:y, month:m }; }
}

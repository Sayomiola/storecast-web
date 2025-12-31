import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../app/auth.service';
import { HomeService } from '../../app/home.service';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard {
  loading = false;
  error: string | null = null;
  windowDays = 14;
  lowStockCount = 0;
  runoutSoonDays = 7;
  runoutSoonCount = 0;
  totalBudget = 0;
  totalSpend = 0;
  totalItems = 0;
  vendorsRecent = 0;
  year = new Date().getUTCFullYear();
  month = new Date().getUTCMonth() + 1;
  currency = 'NGN';
  // spend history for chart
  spendHistory: { label: string; spend: number }[] = [];
  private chart: any = null;

  constructor(private http: HttpClient, private auth: AuthService, private homes: HomeService){
    this.homes.currentId$?.subscribe(()=> this.load());
    this.homes.homes$?.subscribe(()=> this.load());
    this.load();
  }
  get api(){ return this.auth.api; }
  get homeId(){ return this.homes.currentId(); }
  get spendPct(): number { return this.totalBudget > 0 ? Math.min(100, Math.max(0, Number(this.totalSpend) / Number(this.totalBudget) * 100)) : 0; }
  fmtMoney(n: number): string { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: this.currency }).format(n); } catch { return String(n); } }
  async load(){
    const hid = this.homeId; if(!hid) return;
    if(this.loading) return; this.loading = true; this.error = null;
    try{
      const res: any = await this.http.get(`${this.api}/homes/${hid}/stats`).toPromise();
      this.windowDays = Number(res?.windowDays || 14);
      this.lowStockCount = Number(res?.lowStockCount || 0);
      this.runoutSoonDays = Number(res?.runoutSoonDays || 7);
      this.runoutSoonCount = Number(res?.runoutSoonCount || 0);
      this.totalItems = Number(res?.totalItems || 0);
      this.vendorsRecent = Number(res?.vendorsWithRecentPrices || 0);
      const b = res?.budget || {};
      this.year = Number(b?.year || this.year);
      this.month = Number(b?.month || this.month);
      this.totalBudget = Number(b?.totalBudget || 0);
      this.totalSpend = Number(b?.totalSpend || 0);
      // Real spend series
      const series: any[] = await this.http.get<any[]>(`${this.api}/homes/${hid}/expenses/monthly?months=12`).toPromise() || [];
      this.spendHistory = series.map(r => ({ label: `${r.year}-${String(r.month).padStart(2,'0')}`, spend: Number(r.spend||0) }));
      setTimeout(()=> this.renderChart(), 0);
    } catch (e: any) {
      this.error = 'Failed to load dashboard';
    } finally {
      this.loading = false;
    }
  }

  private renderChart(){
    const el = document.getElementById('dashSpendChart') as HTMLCanvasElement | null;
    const w: any = window as any;
    if(!el || !w.Chart) return;
    if (this.chart && this.chart.destroy) try{ this.chart.destroy(); } catch {}
    const Chart = w.Chart;
    const data = this.spendHistory;
    this.chart = new Chart(el.getContext('2d'), {
      type: 'line',
      data: { labels: data.map(d=>d.label), datasets: [{ label: 'Spend', data: data.map(d=>d.spend), borderColor: '#7C6EF6', backgroundColor: 'rgba(124,110,246,.2)', tension: .2, fill: true }] },
      options: { responsive: true, plugins:{ legend:{ display:false }}, scales:{ x:{ display:true }, y:{ display:true, ticks:{ callback:(v:any)=>this.fmtMoney(Number(v)) } } } }
    });
  }
}

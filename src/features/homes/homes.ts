import { Component, OnInit } from '@angular/core';
import { HomeService, Home } from '../../app/home.service';
import { ToastService } from '../../app/toast.service';

@Component({
  selector: 'app-homes',
  templateUrl: './homes.html',
  styleUrl: './homes.scss',
  standalone: false
})
export class Homes implements OnInit {
  homes: Home[] = [];
  name = '';
  address = '';
  familySize: number | null = null;
  incomeLevel: string = '';
  editing: { [id: string]: string } = {};
  constructor(private svc: HomeService, private toast: ToastService){
    this.svc.homes$.subscribe(h => this.homes = h);
  }
  ngOnInit(){ this.svc.ensureLoaded(); }
  add(){
    const name = this.name.trim(); if(!name) return;
    this.svc.add(name, {
      address: this.address?.trim() || undefined,
      familySize: this.familySize || undefined,
      incomeLevel: this.incomeLevel || undefined
    });
    this.name=''; this.address=''; this.familySize=null; this.incomeLevel='';
  }
  startEdit(h: Home){ this.editing[h.id] = h.name; }
  async saveEdit(h: Home){ const v=(this.editing[h.id]||'').trim(); if(!v){return;} try{ await this.svc.rename(h.id, v); this.toast.ok('Home renamed'); } catch { this.toast.err('Rename failed'); } delete this.editing[h.id]; }
  cancelEdit(h: Home){ delete this.editing[h.id]; }
  remove(h: Home){
    if(!confirm(`Delete home "${h.name}"?`)) return;
    const ok = this.svc.remove(h.id);
    if(!ok) this.toast.warn('At least one home is required.'); else this.toast.ok('Home deleted');
  }
}

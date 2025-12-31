import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { HomeService } from './home.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private homes: HomeService, private router: Router) {}
  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    const required: string[] = route.data['roles'] || [];
    if (!required.length) return true;
    const home = this.homes.list().find(h => h.id === this.homes.currentId());
    const role = (home?.role || '').toLowerCase();
    const ok = required.some(r => r.toLowerCase() === role);
    return ok ? true : this.router.parseUrl('/dashboard');
  }
}


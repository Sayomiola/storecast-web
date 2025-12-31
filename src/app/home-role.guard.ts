import { Injectable } from '@angular/core';
import { CanActivate, UrlTree, Router } from '@angular/router';
import { HomeService } from './home.service';

@Injectable({ providedIn: 'root' })
export class HomeRoleGuard implements CanActivate {
  constructor(private homes: HomeService, private router: Router) {}
  canActivate(): boolean | UrlTree {
    const home = this.homes.list().find(h => h.id === this.homes.currentId());
    if (!home) return this.router.parseUrl('/homes');
    // Admin or Contributor required for guarded routes (e.g., invites)
    const role = (home.role || '').toLowerCase();
    return role === 'admin'.toLowerCase() || role === 'contributor'.toLowerCase() ? true : this.router.parseUrl('/dashboard');
  }
}


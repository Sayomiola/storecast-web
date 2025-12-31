import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './auth.guard';
import { RoleGuard } from './role.guard';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', canActivate: [AuthGuard], loadChildren: () => import('../features/dashboard/dashboard-module').then(m => m.DashboardModule) },
  { path: 'inventory', canActivate: [AuthGuard], loadChildren: () => import('../features/inventory/inventory-module').then(m => m.InventoryModule) },
  { path: 'shopping', canActivate: [AuthGuard], loadChildren: () => import('../features/shopping/shopping-module').then(m => m.ShoppingModule) },
  { path: 'budgets', canActivate: [AuthGuard, RoleGuard], data: { roles: ['Admin','Contributor'] }, loadChildren: () => import('../features/budgets/budgets-module').then(m => m.BudgetsModule) },
  { path: 'vendors', canActivate: [AuthGuard], loadChildren: () => import('../features/vendors/vendors-module').then(m => m.VendorsModule) },
  { path: 'reports', canActivate: [AuthGuard], loadChildren: () => import('../features/reports/reports-module').then(m => m.ReportsModule) },
  { path: 'settings', canActivate: [AuthGuard, RoleGuard], data: { roles: ['Admin'] }, loadChildren: () => import('../features/settings/settings-module').then(m => m.SettingsModule) },
  // Nested under settings/vendor-requests via feature routing
  { path: 'homes', canActivate: [AuthGuard, RoleGuard], data: { roles: ['Admin'] }, loadChildren: () => import('../features/homes/homes-module').then(m => m.HomesModule) },
  { path: 'invites', canActivate: [AuthGuard, RoleGuard], data: { roles: ['Admin'] }, loadChildren: () => import('../features/invites/invites-module').then(m => m.InvitesModule) },
  { path: 'join', loadChildren: () => import('../features/accept/accept-module').then(m => m.AcceptModule) },
  { path: 'login', loadChildren: () => import('../features/auth/auth-module').then(m => m.AuthModule) },
  { path: '**', redirectTo: 'dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }

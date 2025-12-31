import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Settings } from './settings';
const routes: Routes = [
  { path: '', component: Settings },
  { path: 'vendor-requests', loadChildren: () => import('../vendor-requests/vendor-requests-module').then(m => m.VendorRequestsModule) }
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SettingsRoutingModule { }


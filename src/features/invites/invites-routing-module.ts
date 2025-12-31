import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Invites } from './invites';
import { HomeRoleGuard } from '../../app/home-role.guard';

const routes: Routes = [
  { path: '', component: Invites, canActivate: [HomeRoleGuard] }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class InvitesRoutingModule { }


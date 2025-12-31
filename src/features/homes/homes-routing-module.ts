import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Homes } from './homes';

const routes: Routes = [
  { path: '', component: Homes }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class HomesRoutingModule { }

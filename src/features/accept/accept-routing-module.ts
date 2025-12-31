import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Accept } from './accept';

const routes: Routes = [
  { path: '', component: Accept }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AcceptRoutingModule { }


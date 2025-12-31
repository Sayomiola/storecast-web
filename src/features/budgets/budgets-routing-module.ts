import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Budgets } from './budgets.page';

const routes: Routes = [{ path: '', component: Budgets }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BudgetsRoutingModule { }

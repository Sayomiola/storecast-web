import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DecimalPipe, NgClass } from '@angular/common';

import { BudgetsRoutingModule } from './budgets-routing-module';
// Use the implemented component (same selector/template)
import { Budgets } from './budgets.page';


@NgModule({
  declarations: [
    Budgets
  ],
  imports: [
    CommonModule,
    FormsModule,
    BudgetsRoutingModule,
    NgClass
  ],
  providers: [DecimalPipe]
})
export class BudgetsModule { }

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { InventoryRoutingModule } from './inventory-routing-module';
import { Inventory } from './inventory';


@NgModule({
  declarations: [
    Inventory
  ],
  imports: [
    CommonModule,
    FormsModule,
    InventoryRoutingModule
  ]
})
export class InventoryModule { }

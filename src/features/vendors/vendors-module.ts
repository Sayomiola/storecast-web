import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { VendorsRoutingModule } from './vendors-routing-module';
import { Vendors } from './vendors';


@NgModule({
  declarations: [
    Vendors
  ],
  imports: [CommonModule, FormsModule, VendorsRoutingModule]
})
export class VendorsModule { }

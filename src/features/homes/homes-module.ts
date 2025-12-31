import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HomesRoutingModule } from './homes-routing-module';
import { Homes } from './homes';

@NgModule({
  declarations: [Homes],
  imports: [CommonModule, FormsModule, HomesRoutingModule]
})
export class HomesModule { }

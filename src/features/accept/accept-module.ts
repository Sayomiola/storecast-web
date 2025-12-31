import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AcceptRoutingModule } from './accept-routing-module';
import { Accept } from './accept';

@NgModule({
  declarations: [Accept],
  imports: [CommonModule, FormsModule, AcceptRoutingModule]
})
export class AcceptModule { }

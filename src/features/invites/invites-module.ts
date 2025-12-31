import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InvitesRoutingModule } from './invites-routing-module';
import { Invites } from './invites';

@NgModule({
  declarations: [Invites],
  imports: [CommonModule, FormsModule, InvitesRoutingModule]
})
export class InvitesModule { }


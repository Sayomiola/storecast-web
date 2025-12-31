import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { VendorRequests } from './vendor-requests';
import { RoleGuard } from '../../app/role.guard';

@NgModule({
  declarations: [VendorRequests],
  imports: [CommonModule, FormsModule, RouterModule.forChild([
    { path: '', component: VendorRequests, canActivate: [RoleGuard], data: { roles: ['Admin'] } }
  ])]
})
export class VendorRequestsModule {}

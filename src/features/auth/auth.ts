import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../app/auth.service';

@Component({
  selector: 'app-auth',
  standalone: false,
  template: `
  <section class="auth-hero d-flex align-items-center min-vh-100">
    <div class="container">
      <div class="row justify-content-center">
        <div class="col-12" style="max-width: 630px;">
          <div class="brand text-center mb-4">
            <img class="brand-wordmark brand-dark" src="assets/brand/logos/storecast-wordmark.svg" alt="StoreCast"/>
            <img class="brand-wordmark brand-light" src="assets/brand/logos/storecast-wordmark-light.svg" alt="StoreCast"/>
            <div class="text-body-secondary mt-1">Inventory intelligence, simplified.</div>
          </div>
          <div class="card shadow-sm border-0">
            <div class="card-body p-4">
              <ul class="nav nav-pills small mb-3">
                <li class="nav-item"><a class="nav-link" [class.active]="mode==='login'" (click)="mode='login'">Sign in</a></li>
                <li class="nav-item"><a class="nav-link" [class.active]="mode==='register'" (click)="mode='register'">Register</a></li>
                <li class="nav-item ms-auto"><a class="nav-link" [class.active]="mode==='forgot'" (click)="mode='forgot'">Forgot</a></li>
                <li class="nav-item"><a class="nav-link" [class.active]="mode==='reset'" (click)="mode='reset'">Reset</a></li>
              </ul>

              <form *ngIf="mode==='login'" (ngSubmit)="onSubmit()" class="vstack gap-3">
                <div>
                  <label class="form-label">Email</label>
                  <input name="email" [(ngModel)]="email" type="email" class="form-control form-control-lg" required />
                </div>
                <div>
                  <label class="form-label">Password</label>
                  <input name="password" [(ngModel)]="password" type="password" class="form-control form-control-lg" required />
                </div>
                <button class="btn btn-primary btn-lg w-100" [disabled]="loading">{{ loading ? 'Signing in…' : 'Continue' }}</button>
              </form>

              <form *ngIf="mode==='register'" (ngSubmit)="onRegister()" class="vstack gap-3">
                <div>
                  <label class="form-label">Email</label>
                  <input name="email" [(ngModel)]="email" type="email" class="form-control form-control-lg" required />
                </div>
                <div>
                  <label class="form-label">Password</label>
                  <input name="password" [(ngModel)]="password" type="password" class="form-control form-control-lg" required />
                </div>
                <button class="btn btn-primary btn-lg w-100" [disabled]="loading">{{ loading ? 'Creating…' : 'Create account' }}</button>
              </form>

              <form *ngIf="mode==='forgot'" (ngSubmit)="onForgot()" class="vstack gap-3">
                <div>
                  <label class="form-label">Email</label>
                  <input name="email" [(ngModel)]="email" type="email" class="form-control form-control-lg" required />
                </div>
                <button class="btn btn-primary btn-lg w-100" [disabled]="loading">{{ loading ? 'Sending…' : 'Send code' }}</button>
              </form>

              <form *ngIf="mode==='reset'" (ngSubmit)="onReset()" class="vstack gap-3">
                <div>
                  <label class="form-label">Email</label>
                  <input name="email" [(ngModel)]="email" type="email" class="form-control form-control-lg" required />
                </div>
                <div>
                  <label class="form-label">Code</label>
                  <input name="code" [(ngModel)]="code" maxlength="6" class="form-control form-control-lg" required />
                </div>
                <div>
                  <label class="form-label">New password</label>
                  <input name="password" [(ngModel)]="password" type="password" class="form-control form-control-lg" required />
                </div>
                <button class="btn btn-primary btn-lg w-100" [disabled]="loading">{{ loading ? 'Resetting…' : 'Reset password' }}</button>
              </form>

              <div *ngIf="error" class="text-danger small mt-2">{{ error }}</div>
              <div *ngIf="okMsg" class="text-success small mt-2">{{ okMsg }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
  `,
  styleUrl: './auth.scss'
})
export class Auth {
  mode: 'login'|'register'|'forgot'|'reset' = 'login';
  email = '';
  password = '';
  code = '';
  loading = false;
  error: string | null = null;
  okMsg: string | null = null;
  constructor(private auth: AuthService, private router: Router) {}

  async onSubmit() {
    this.loading = true; this.error = null;
    const ok = await this.auth.login(this.email, this.password);
    this.loading = false;
    if (ok) {
      try {
        const pending = localStorage.getItem('sc_pending_invite');
        if (pending) { localStorage.removeItem('sc_pending_invite'); this.router.navigateByUrl('/join?token=' + encodeURIComponent(pending)); return; }
      } catch {}
      this.router.navigateByUrl('/dashboard');
    } else {
      this.error = 'Invalid credentials';
    }
  }

  async onRegister(){
    this.loading = true; this.error = null; this.okMsg = null;
    const ok = await this.auth.register(this.email, this.password);
    this.loading = false;
    if (ok) {
      this.router.navigateByUrl('/dashboard');
    } else {
      this.error = 'Registration failed';
    }
  }

  async onForgot(){
    this.loading = true; this.error = null; this.okMsg = null;
    const ok = await this.auth.forgot(this.email);
    this.loading = false;
    if (ok) this.okMsg = 'Code sent to your email'; else this.error = 'Unable to send code';
  }

  async onReset(){
    this.loading = true; this.error = null; this.okMsg = null;
    const ok = await this.auth.reset(this.email, this.code, this.password);
    this.loading = false;
    if (ok) { this.okMsg = 'Password updated. You can sign in now.'; this.mode='login'; }
    else { this.error = 'Reset failed'; }
  }
}


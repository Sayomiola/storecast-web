import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../app/auth.service';
import { HomeService } from '../../app/home.service';
import { ToastService } from '../../app/toast.service';

@Component({
  selector: 'app-accept',
  templateUrl: './accept.html',
  standalone: false
})
export class Accept implements OnInit {
  token = '';
  code = '';
  email = '';
  password = '';
  confirm = '';
  status: 'idle' | 'working' | 'done' | 'error' = 'idle';
  message = '';
  step = 1; // 1=verify, 2=set password

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private auth: AuthService,
    private homes: HomeService,
    private toast: ToastService
  ) {}

  ngOnInit(){
    this.token = this.route.snapshot.queryParamMap.get('token') || '';
    // For the new flow, allow anonymous users to verify by email+code
    // and set a password without redirecting to /login.
    // If already authenticated and token is present, you may call accept() manually.
  }

  async accept(){
    this.status = 'working';
    try{
      const res: any = await this.http.post(`${this.auth.api}/invites/accept`, { token: this.token }).toPromise();
      this.toast.ok('Invite accepted');
      await this.homes.syncFromServer();
      if(res?.homeId){ this.homes.switch(String(res.homeId)); }
      this.status = 'done';
      this.router.navigateByUrl('/dashboard');
    }catch{
      this.status = 'error';
      this.message = 'Invite acceptance failed. Provide a valid token or 6‑digit code and ensure you are logged in with the invited email.';
      this.toast.err('Invite acceptance failed');
    }
  }

  async verify(){
    if(!this.email || !this.code){ this.message = 'Enter email and code.'; this.status='error'; return; }
    this.status = 'working'; this.message='';
    try{
      const res: any = await this.http.post(`${this.auth.api}/invites/verify`, { email: this.email.trim(), code: this.code.trim() }).toPromise();
      this.nonce = res?.nonce;
      if(!this.nonce){ throw new Error('Missing nonce'); }
      this.step = 2; this.status='idle';
      this.toast.ok('Code verified');
    }catch{
      this.status='error'; this.message='Verification failed. Check email and code.'; this.toast.err('Verification failed');
    }
  }

  private nonce: string | null = null;
  async complete(){
    if(!this.nonce){ this.message='Missing verification'; this.status='error'; return; }
    if(!this.password || this.password !== this.confirm){ this.message='Passwords do not match'; this.status='error'; return; }
    this.status='working';
    try{
      const res: any = await this.http.post(`${this.auth.api}/invites/complete`, { email: this.email.trim(), password: this.password, nonce: this.nonce, deviceId: this.auth.deviceId }).toPromise();
      if(res?.accessToken && res?.refreshToken && res?.userId){ this.auth.setSession(res.userId, res.accessToken, res.refreshToken); }
      this.toast.ok('Invite accepted');
      await this.homes.syncFromServer();
      if(res?.homeId){ this.homes.switch(String(res.homeId)); }
      this.status='done';
      this.router.navigateByUrl('/dashboard');
    }catch{
      this.status='error'; this.message='Completion failed'; this.toast.err('Completion failed');
    }
  }
}

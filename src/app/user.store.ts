import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface UserInfo {
  userId?: string | null;
  email?: string | null;
  isAuthenticated: boolean;
}

@Injectable({ providedIn: 'root' })
export class UserStore {
  private readonly _state = new BehaviorSubject<UserInfo>({ isAuthenticated: false });
  readonly state$ = this._state.asObservable();

  set(info: Partial<UserInfo>) {
    const prev = this._state.value;
    this._state.next({ ...prev, ...info, isAuthenticated: !!(info.userId ?? prev.userId) });
  }

  clear() { this._state.next({ isAuthenticated: false }); }
}


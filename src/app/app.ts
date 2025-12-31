import { Component, OnInit, signal } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { TelemetryService } from './telemetry.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  standalone: false,
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected readonly title = signal('storecast-web');
  constructor(private router: Router, private telemetry: TelemetryService) {}
  ngOnInit(): void {
    // Basic page view tracking on navigation
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.telemetry.pageView());
  }
}


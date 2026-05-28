import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

import { TELEMETRY_API_CONFIG } from './shared/api/api-config';
import { StatusTag } from './shared/ui/status-tag/status-tag';

interface ShellNavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: string;
  readonly description: string;
}

const SHELL_NAV_ITEMS: readonly ShellNavItem[] = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: 'pi pi-chart-line',
    description: 'Overview metrics and attention signals',
  },
  {
    label: 'Sessions',
    path: '/sessions',
    icon: 'pi pi-table',
    description: 'Searchable playtest session explorer',
  },
  {
    label: 'Players',
    path: '/players',
    icon: 'pi pi-users',
    description: 'Player history and progression signals',
  },
  {
    label: 'Diagnostics',
    path: '/diagnostics',
    icon: 'pi pi-wrench',
    description: 'Errors, long frames, and regressions',
  },
  {
    label: 'Design Insights',
    path: '/design-insights',
    icon: 'pi pi-sparkles',
    description: 'Area pacing and balance questions',
  },
];

@Component({
  selector: 'app-root',
  imports: [ButtonModule, RouterLink, RouterLinkActive, RouterOutlet, StatusTag, TooltipModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly apiConfig = inject(TELEMETRY_API_CONFIG);

  protected readonly productName = 'Telemetry Studio';
  protected readonly phaseLabel = 'Phase 07 analytics';
  protected readonly navItems = SHELL_NAV_ITEMS;
  protected readonly apiStatusLabel = this.apiConfig.datasetLabel;
  protected readonly environmentLabel = this.apiConfig.environmentLabel;
  protected readonly healthEndpoint = `${this.apiConfig.baseUrl}/health`;
}

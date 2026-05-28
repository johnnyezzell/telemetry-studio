import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'dashboard',
    title: 'Dashboard | Telemetry Studio',
    loadComponent: () =>
      import('./features/dashboard/dashboard-page').then((module) => module.DashboardPage),
  },
  {
    path: 'sessions/:sessionId',
    title: 'Session Detail | Telemetry Studio',
    loadComponent: () =>
      import('./features/session-detail/session-detail-page').then(
        (module) => module.SessionDetailPage,
      ),
  },
  {
    path: 'sessions',
    title: 'Sessions | Telemetry Studio',
    loadComponent: () =>
      import('./features/sessions/sessions-page').then((module) => module.SessionsPage),
  },
  {
    path: 'players/:playerId',
    title: 'Player Detail | Telemetry Studio',
    loadComponent: () =>
      import('./features/players/players-page').then((module) => module.PlayersPage),
  },
  {
    path: 'players',
    title: 'Players | Telemetry Studio',
    loadComponent: () =>
      import('./features/players/players-page').then((module) => module.PlayersPage),
  },
  {
    path: 'diagnostics',
    title: 'Diagnostics | Telemetry Studio',
    loadComponent: () =>
      import('./features/diagnostics/diagnostics-page').then((module) => module.DiagnosticsPage),
  },
  {
    path: 'design-insights',
    title: 'Design Insights | Telemetry Studio',
    loadComponent: () =>
      import('./features/design-insights/design-insights-page').then(
        (module) => module.DesignInsightsPage,
      ),
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];

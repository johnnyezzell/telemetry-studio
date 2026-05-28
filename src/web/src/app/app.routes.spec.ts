import { routes } from './app.routes';
import { DashboardPage } from './features/dashboard/dashboard-page';
import { DesignInsightsPage } from './features/design-insights/design-insights-page';
import { DiagnosticsPage } from './features/diagnostics/diagnostics-page';
import { PlayersPage } from './features/players/players-page';
import { SessionDetailPage } from './features/session-detail/session-detail-page';
import { SessionsPage } from './features/sessions/sessions-page';

describe('routes', () => {
  it('declares the Phase 07 route structure', () => {
    expect(routes.map((route) => route.path)).toEqual([
      '',
      'dashboard',
      'sessions/:sessionId',
      'sessions',
      'players/:playerId',
      'players',
      'diagnostics',
      'design-insights',
      '**',
    ]);
    expect(routes[0]).toEqual(jasmine.objectContaining({ redirectTo: 'dashboard' }));
    expect(routes.at(-1)).toEqual(jasmine.objectContaining({ redirectTo: 'dashboard' }));
  });

  it('lazy-loads every feature shell', async () => {
    await expectLoadedComponent('dashboard', DashboardPage);
    await expectLoadedComponent('sessions/:sessionId', SessionDetailPage);
    await expectLoadedComponent('sessions', SessionsPage);
    await expectLoadedComponent('players/:playerId', PlayersPage);
    await expectLoadedComponent('players', PlayersPage);
    await expectLoadedComponent('diagnostics', DiagnosticsPage);
    await expectLoadedComponent('design-insights', DesignInsightsPage);
  });
});

async function expectLoadedComponent(path: string, expectedComponent: unknown): Promise<void> {
  const route = routes.find((candidate) => candidate.path === path);

  if (!route?.loadComponent) {
    fail(`Route ${path} does not define loadComponent.`);
    return;
  }

  const loadedComponent: unknown = await Promise.resolve(route.loadComponent() as Promise<unknown>);
  expect(loadedComponent).toBe(expectedComponent);
}

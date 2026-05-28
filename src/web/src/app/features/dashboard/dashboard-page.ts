import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';

import { normalizeApiError, ApiErrorState } from '../../shared/api/api-error';
import {
  OverviewBreakdownResponse,
  OverviewResponse,
  SessionSummaryResponse,
} from '../../shared/api/api-contracts';
import { OverviewQuery, TelemetryApiClient } from '../../shared/api/api-client';
import { FilterBar, FilterChip } from '../../shared/ui/filter-bar/filter-bar';
import { MetricCard, MetricTone } from '../../shared/ui/metric-card/metric-card';
import { StatePanel, UiState } from '../../shared/ui/state-panel/state-panel';
import { StatusTag } from '../../shared/ui/status-tag/status-tag';
import {
  TelemetryFilterDraft,
  defaultTelemetryFilterDraft,
  overviewDraftToQuery,
  parseTelemetryFilterDraft,
  serializeOverviewRouteParams,
  telemetryFilterChips,
} from '../telemetry-query-state';

interface SelectOption<T> {
  readonly label: string;
  readonly value: T;
}

interface DashboardMetric {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly icon: string;
  readonly tone: MetricTone;
}

@Component({
  selector: 'app-dashboard-page',
  imports: [
    ButtonModule,
    DatePickerModule,
    FilterBar,
    FormsModule,
    MetricCard,
    RouterLink,
    SelectModule,
    SkeletonModule,
    StatePanel,
    StatusTag,
    TooltipModule,
  ],
  templateUrl: './dashboard-page.html',
})
export class DashboardPage implements OnInit {
  private readonly api = inject(TelemetryApiClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly integerFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  private readonly decimalFormatter = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  });

  protected dashboardFilters: TelemetryFilterDraft = defaultTelemetryFilterDraft();
  protected readonly viewState = signal<UiState>('loading');
  protected readonly overview = signal<OverviewResponse | null>(null);
  protected readonly recentSessions = signal<SessionSummaryResponse[]>([]);
  protected readonly activeFilters = signal<readonly FilterChip[]>([]);
  protected readonly metrics = signal<readonly DashboardMetric[]>([]);
  protected readonly error = signal<ApiErrorState | null>(null);
  protected readonly currentQuery = signal<OverviewQuery>({});

  protected readonly buildOptions: SelectOption<string>[] = [
    { label: 'v0.6.0-alpha', value: 'v0.6.0-alpha' },
    { label: 'v0.6.1-alpha', value: 'v0.6.1-alpha' },
    { label: 'v0.6.2-alpha', value: 'v0.6.2-alpha' },
  ];

  protected readonly platformOptions: SelectOption<string>[] = [
    { label: 'Windows', value: 'windows' },
    { label: 'Linux', value: 'linux' },
    { label: 'macOS', value: 'macos' },
    { label: 'Editor', value: 'editor' },
  ];

  ngOnInit(): void {
    this.dashboardFilters = parseTelemetryFilterDraft(this.route.snapshot.queryParamMap);
    this.applyDashboardQuery(overviewDraftToQuery(this.dashboardFilters));
  }

  protected applyFilters(): void {
    this.applyDashboardQuery(overviewDraftToQuery(this.dashboardFilters));
  }

  protected resetFilters(): void {
    this.dashboardFilters = defaultTelemetryFilterDraft();
    this.applyDashboardQuery(overviewDraftToQuery(this.dashboardFilters));
  }

  protected retry(): void {
    this.loadDashboard(this.currentQuery());
  }

  protected sessionQueryParams(): Record<string, string | number | boolean> {
    return serializeOverviewRouteParams(this.currentQuery());
  }

  protected formatCount(value: number): string {
    return this.integerFormatter.format(value);
  }

  protected formatMinutes(seconds: number): string {
    return `${this.integerFormatter.format(Math.round(seconds / 60))} min`;
  }

  protected formatHours(seconds: number): string {
    return `${this.decimalFormatter.format(seconds / 3600)} h`;
  }

  protected percentage(part: number, total: number): number {
    return Math.round((part / Math.max(total, 1)) * 100);
  }

  protected durationBarHeight(durationSeconds: number): number {
    const maxDuration = Math.max(
      ...this.recentSessions().map((session) => session.durationSeconds),
      1,
    );
    return Math.max(12, Math.round((durationSeconds / maxDuration) * 100));
  }

  protected breakdownLabel(breakdown: OverviewBreakdownResponse): string {
    return `${breakdown.key}: ${this.formatCount(breakdown.sessionCount)} sessions`;
  }

  private applyDashboardQuery(query: OverviewQuery): void {
    this.currentQuery.set(query);
    this.activeFilters.set(telemetryFilterChips(query));
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: serializeOverviewRouteParams(query),
    });
    this.loadDashboard(query);
  }

  private loadDashboard(query: OverviewQuery): void {
    this.viewState.set('loading');
    this.error.set(null);

    forkJoin({
      overview: this.api.getOverview(query),
      sessions: this.api.getSessions({
        ...query,
        page: 1,
        pageSize: 100,
        sort: 'startedAt',
        direction: 'asc',
      }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ overview, sessions }) => {
          this.overview.set(overview);
          this.recentSessions.set([...sessions.items]);
          this.metrics.set(this.buildMetrics(overview));
          this.viewState.set(overview.totals.sessionCount === 0 ? 'empty' : 'ready');
        },
        error: (error: unknown) => {
          this.overview.set(null);
          this.recentSessions.set([]);
          this.metrics.set([]);
          this.error.set(normalizeApiError(error));
          this.viewState.set('error');
        },
      });
  }

  private buildMetrics(overview: OverviewResponse): readonly DashboardMetric[] {
    return [
      {
        label: 'Players',
        value: this.formatCount(overview.totals.playerCount),
        detail: `${this.formatCount(overview.totals.sessionCount)} sessions in scope`,
        icon: 'pi pi-users',
        tone: 'good',
      },
      {
        label: 'Avg Duration',
        value: this.formatMinutes(overview.totals.averageDurationSeconds),
        detail: `${this.formatHours(this.totalPlaytimeSeconds(overview))} total playtime`,
        icon: 'pi pi-clock',
        tone: 'info',
      },
      {
        label: 'Combat',
        value: this.formatCount(overview.totals.killCount),
        detail: `${this.formatCount(overview.totals.deathCount)} deaths`,
        icon: 'pi pi-bolt',
        tone: 'warn',
      },
      {
        label: 'Diagnostics',
        value: this.formatCount(overview.totals.errorCount),
        detail: `${this.formatCount(overview.totals.longFrameCount)} long frames`,
        icon: 'pi pi-exclamation-triangle',
        tone: 'danger',
      },
    ];
  }

  private totalPlaytimeSeconds(overview: OverviewResponse): number {
    return overview.totals.sessionCount * overview.totals.averageDurationSeconds;
  }
}

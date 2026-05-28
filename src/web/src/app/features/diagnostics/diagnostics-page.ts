import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

import { normalizeApiError, ApiErrorState } from '../../shared/api/api-error';
import {
  BuildRegressionResponse,
  DiagnosticEventListResponse,
} from '../../shared/api/api-contracts';
import { DiagnosticQuery, TelemetryApiClient } from '../../shared/api/api-client';
import { FilterBar, FilterChip } from '../../shared/ui/filter-bar/filter-bar';
import { MetricCard, MetricTone } from '../../shared/ui/metric-card/metric-card';
import { StatePanel, UiState } from '../../shared/ui/state-panel/state-panel';
import { StatusTag } from '../../shared/ui/status-tag/status-tag';
import {
  RouteQueryParams,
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

interface DiagnosticsFilterDraft extends TelemetryFilterDraft {
  area: string | null;
}

interface DiagnosticsMetric {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly icon: string;
  readonly tone: MetricTone;
}

@Component({
  selector: 'app-diagnostics-page',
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
    TableModule,
    TagModule,
    TooltipModule,
  ],
  templateUrl: './diagnostics-page.html',
})
export class DiagnosticsPage implements OnInit {
  private readonly api = inject(TelemetryApiClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly integerFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

  protected diagnosticsFilters: DiagnosticsFilterDraft = defaultDiagnosticsFilterDraft();
  protected readonly viewState = signal<UiState>('loading');
  protected readonly error = signal<ApiErrorState | null>(null);
  protected readonly currentQuery = signal<DiagnosticQuery>({});
  protected readonly activeFilters = signal<readonly FilterChip[]>([]);
  protected readonly errors = signal<DiagnosticEventListResponse | null>(null);
  protected readonly longFrames = signal<DiagnosticEventListResponse | null>(null);
  protected readonly regressions = signal<BuildRegressionResponse | null>(null);
  protected readonly metrics = signal<readonly DiagnosticsMetric[]>([]);
  protected readonly errorItems = computed(() => [...(this.errors()?.items ?? [])]);
  protected readonly longFrameItems = computed(() => [...(this.longFrames()?.items ?? [])]);
  protected readonly regressionItems = computed(() => [...(this.regressions()?.builds ?? [])]);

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

  protected readonly areaOptions: SelectOption<string>[] = [
    { label: 'Cradle', value: 'Cradle' },
    { label: 'Rust Bucket', value: 'Rust Bucket' },
    { label: 'The Belt', value: 'The Belt' },
    { label: 'Dread Halo', value: 'Dread Halo' },
    { label: 'Void Garden', value: 'Void Garden' },
    { label: 'Titans Shadow', value: 'Titans Shadow' },
  ];

  ngOnInit(): void {
    this.diagnosticsFilters = parseDiagnosticsFilterDraft(this.route.snapshot.queryParamMap);
    this.applyDiagnosticsQuery(diagnosticsDraftToQuery(this.diagnosticsFilters));
  }

  protected applyFilters(): void {
    this.applyDiagnosticsQuery(diagnosticsDraftToQuery(this.diagnosticsFilters));
  }

  protected resetFilters(): void {
    this.diagnosticsFilters = defaultDiagnosticsFilterDraft();
    this.applyDiagnosticsQuery(diagnosticsDraftToQuery(this.diagnosticsFilters));
  }

  protected retry(): void {
    this.loadDiagnostics(this.currentQuery());
  }

  protected formatCount(value: number): string {
    return this.integerFormatter.format(value);
  }

  protected formatMinutes(seconds: number): string {
    return `${this.integerFormatter.format(Math.round(seconds / 60))} min`;
  }

  protected formatMilliseconds(value: number | null): string {
    return value === null ? 'n/a' : `${this.integerFormatter.format(value)} ms`;
  }

  protected formatDate(value: string): string {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(value));
  }

  protected formatDelta(value: number): string {
    if (value > 0) {
      return `+${this.formatCount(value)}`;
    }

    return this.formatCount(value);
  }

  protected deltaSeverity(value: number): 'success' | 'warn' | 'danger' | 'secondary' {
    if (value < 0) {
      return 'success';
    }

    if (value > 0) {
      return 'danger';
    }

    return 'secondary';
  }

  protected sessionQueryParams(): RouteQueryParams {
    return serializeDiagnosticsRouteParams(this.currentQuery());
  }

  private applyDiagnosticsQuery(query: DiagnosticQuery): void {
    this.currentQuery.set(query);
    this.activeFilters.set(diagnosticsFilterChips(query));
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: serializeDiagnosticsRouteParams(query),
    });
    this.loadDiagnostics(query);
  }

  private loadDiagnostics(query: DiagnosticQuery): void {
    this.viewState.set('loading');
    this.error.set(null);

    forkJoin({
      errors: this.api.getDiagnosticErrors(query),
      longFrames: this.api.getDiagnosticLongFrames(query),
      regressions: this.api.getBuildRegressions(query),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ errors, longFrames, regressions }) => {
          this.errors.set(errors);
          this.longFrames.set(longFrames);
          this.regressions.set(regressions);
          this.metrics.set(this.buildMetrics(errors, longFrames, regressions));
          this.viewState.set(
            errors.totalCount + longFrames.totalCount + regressions.builds.length === 0
              ? 'empty'
              : 'ready',
          );
        },
        error: (error: unknown) => {
          this.errors.set(null);
          this.longFrames.set(null);
          this.regressions.set(null);
          this.metrics.set([]);
          this.error.set(normalizeApiError(error));
          this.viewState.set('error');
        },
      });
  }

  private buildMetrics(
    errors: DiagnosticEventListResponse,
    longFrames: DiagnosticEventListResponse,
    regressions: BuildRegressionResponse,
  ): readonly DiagnosticsMetric[] {
    const latestRegression = regressions.builds.at(-1);

    return [
      {
        label: 'Errors',
        value: this.formatCount(errors.totalCount),
        detail: 'Warnings and exceptions with session anchors',
        icon: 'pi pi-exclamation-circle',
        tone: errors.totalCount > 0 ? 'danger' : 'good',
      },
      {
        label: 'Long Frames',
        value: this.formatCount(longFrames.totalCount),
        detail: 'Performance spikes sorted by frame cost',
        icon: 'pi pi-gauge',
        tone: longFrames.totalCount > 0 ? 'warn' : 'good',
      },
      {
        label: 'Builds',
        value: this.formatCount(regressions.builds.length),
        detail: 'Regression rows in first-seen build order',
        icon: 'pi pi-code',
        tone: 'info',
      },
      {
        label: 'Latest Error Delta',
        value: latestRegression === undefined ? '0' : this.formatDelta(latestRegression.errorDelta),
        detail: latestRegression?.buildVersion ?? 'No builds in scope',
        icon: 'pi pi-arrow-trend-up',
        tone: latestRegression !== undefined && latestRegression.errorDelta > 0 ? 'danger' : 'good',
      },
    ];
  }
}

function defaultDiagnosticsFilterDraft(): DiagnosticsFilterDraft {
  return {
    ...defaultTelemetryFilterDraft(),
    area: null,
  };
}

function parseDiagnosticsFilterDraft(paramMap: ParamMap): DiagnosticsFilterDraft {
  return {
    ...parseTelemetryFilterDraft(paramMap),
    area: normalizeText(paramMap.get('area')),
  };
}

function diagnosticsDraftToQuery(draft: DiagnosticsFilterDraft): DiagnosticQuery {
  return {
    ...overviewDraftToQuery(draft),
    area: draft.area,
  };
}

function serializeDiagnosticsRouteParams(query: DiagnosticQuery): RouteQueryParams {
  const params = serializeOverviewRouteParams(query);

  if (query.area !== null && query.area !== undefined && query.area !== '') {
    params['area'] = query.area;
  }

  return params;
}

function diagnosticsFilterChips(query: DiagnosticQuery): readonly FilterChip[] {
  const chips = [...telemetryFilterChips(query)];

  if (query.area !== null && query.area !== undefined) {
    chips.push({ label: 'area', value: query.area });
  }

  return chips;
}

function normalizeText(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

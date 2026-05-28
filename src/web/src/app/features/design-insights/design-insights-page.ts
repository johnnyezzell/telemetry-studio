import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

import { normalizeApiError, ApiErrorState } from '../../shared/api/api-error';
import { AreaPacingResponse, DeathSourcesResponse } from '../../shared/api/api-contracts';
import { DesignInsightQuery, TelemetryApiClient } from '../../shared/api/api-client';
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

interface DesignFilterDraft extends TelemetryFilterDraft {
  area: string | null;
}

interface DesignMetric {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly icon: string;
  readonly tone: MetricTone;
}

@Component({
  selector: 'app-design-insights-page',
  imports: [
    ButtonModule,
    DatePickerModule,
    FilterBar,
    FormsModule,
    MetricCard,
    SelectModule,
    SkeletonModule,
    StatePanel,
    StatusTag,
    TableModule,
    TagModule,
    TooltipModule,
  ],
  templateUrl: './design-insights-page.html',
})
export class DesignInsightsPage implements OnInit {
  private readonly api = inject(TelemetryApiClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly integerFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  private readonly percentFormatter = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
    style: 'percent',
  });

  protected designFilters: DesignFilterDraft = defaultDesignFilterDraft();
  protected readonly viewState = signal<UiState>('loading');
  protected readonly error = signal<ApiErrorState | null>(null);
  protected readonly currentQuery = signal<DesignInsightQuery>({});
  protected readonly activeFilters = signal<readonly FilterChip[]>([]);
  protected readonly pacing = signal<AreaPacingResponse | null>(null);
  protected readonly deathSources = signal<DeathSourcesResponse | null>(null);
  protected readonly metrics = signal<readonly DesignMetric[]>([]);
  protected readonly areaRows = computed(() => [...(this.pacing()?.areas ?? [])]);
  protected readonly bossRows = computed(() => [...(this.deathSources()?.bosses ?? [])]);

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
    this.designFilters = parseDesignFilterDraft(this.route.snapshot.queryParamMap);
    this.applyDesignQuery(designDraftToQuery(this.designFilters));
  }

  protected applyFilters(): void {
    this.applyDesignQuery(designDraftToQuery(this.designFilters));
  }

  protected resetFilters(): void {
    this.designFilters = defaultDesignFilterDraft();
    this.applyDesignQuery(designDraftToQuery(this.designFilters));
  }

  protected retry(): void {
    this.loadDesignInsights(this.currentQuery());
  }

  protected formatCount(value: number): string {
    return this.integerFormatter.format(value);
  }

  protected formatMinutes(seconds: number): string {
    return `${this.integerFormatter.format(Math.round(seconds / 60))} min`;
  }

  protected formatPercent(value: number): string {
    return this.percentFormatter.format(value);
  }

  protected barWidth(value: number, max: number): number {
    return Math.max(6, Math.round((value / Math.max(max, 1)) * 100));
  }

  protected maxAreaDuration(response: AreaPacingResponse): number {
    return Math.max(...response.areas.map((area) => area.averageSegmentSeconds), 1);
  }

  protected maxDeathCount(response: DeathSourcesResponse): number {
    return Math.max(...response.deathSources.map((source) => source.deathCount), 1);
  }

  private applyDesignQuery(query: DesignInsightQuery): void {
    this.currentQuery.set(query);
    this.activeFilters.set(designFilterChips(query));
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: serializeDesignRouteParams(query),
    });
    this.loadDesignInsights(query);
  }

  private loadDesignInsights(query: DesignInsightQuery): void {
    this.viewState.set('loading');
    this.error.set(null);

    forkJoin({
      pacing: this.api.getAreaPacing(query),
      deathSources: this.api.getDeathSources(query),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ pacing, deathSources }) => {
          this.pacing.set(pacing);
          this.deathSources.set(deathSources);
          this.metrics.set(this.buildMetrics(pacing, deathSources));
          this.viewState.set(
            pacing.areas.length +
              deathSources.deathSources.length +
              deathSources.enemyKills.length +
              deathSources.bosses.length ===
              0
              ? 'empty'
              : 'ready',
          );
        },
        error: (error: unknown) => {
          this.pacing.set(null);
          this.deathSources.set(null);
          this.metrics.set([]);
          this.error.set(normalizeApiError(error));
          this.viewState.set('error');
        },
      });
  }

  private buildMetrics(
    pacing: AreaPacingResponse,
    deathSources: DeathSourcesResponse,
  ): readonly DesignMetric[] {
    const slowestArea = pacing.areas[0];
    const topDeathSource = deathSources.deathSources[0];
    const topEnemy = deathSources.enemyKills[0];
    const boss = deathSources.bosses[0];

    return [
      {
        label: 'Slowest Area',
        value: slowestArea?.area ?? 'n/a',
        detail:
          slowestArea === undefined
            ? 'No area pacing rows'
            : this.formatMinutes(slowestArea.averageSegmentSeconds),
        icon: 'pi pi-map',
        tone: 'info',
      },
      {
        label: 'Top Death Source',
        value: topDeathSource?.source ?? 'n/a',
        detail:
          topDeathSource === undefined
            ? 'No deaths in scope'
            : `${this.formatCount(topDeathSource.deathCount)} deaths`,
        icon: 'pi pi-heart',
        tone: topDeathSource === undefined ? 'good' : 'warn',
      },
      {
        label: 'Enemy Pressure',
        value: topEnemy?.enemyType ?? 'n/a',
        detail:
          topEnemy === undefined
            ? 'No kills in scope'
            : `${this.formatCount(topEnemy.killCount)} kills`,
        icon: 'pi pi-bolt',
        tone: 'warn',
      },
      {
        label: 'Boss Events',
        value: boss?.bossName ?? 'n/a',
        detail:
          boss === undefined
            ? 'No boss events in scope'
            : `${this.formatCount(boss.eventCount)} events`,
        icon: 'pi pi-sparkles',
        tone: 'info',
      },
    ];
  }
}

function defaultDesignFilterDraft(): DesignFilterDraft {
  return {
    ...defaultTelemetryFilterDraft(),
    area: null,
  };
}

function parseDesignFilterDraft(paramMap: ParamMap): DesignFilterDraft {
  return {
    ...parseTelemetryFilterDraft(paramMap),
    area: normalizeText(paramMap.get('area')),
  };
}

function designDraftToQuery(draft: DesignFilterDraft): DesignInsightQuery {
  return {
    ...overviewDraftToQuery(draft),
    area: draft.area,
  };
}

function serializeDesignRouteParams(query: DesignInsightQuery): RouteQueryParams {
  const params = serializeOverviewRouteParams(query);

  if (query.area !== null && query.area !== undefined && query.area !== '') {
    params['area'] = query.area;
  }

  return params;
}

function designFilterChips(query: DesignInsightQuery): readonly FilterChip[] {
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

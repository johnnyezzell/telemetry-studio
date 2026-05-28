import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

import { normalizeApiError, ApiErrorState } from '../../shared/api/api-error';
import {
  SessionDetailResponse,
  SessionTimelineResponse,
  TimelineEventCategory,
  TimelineEventResponse,
} from '../../shared/api/api-contracts';
import { TelemetryApiClient } from '../../shared/api/api-client';
import { EventCategoryTag } from '../../shared/ui/event-category-tag/event-category-tag';
import { MetricCard, MetricTone } from '../../shared/ui/metric-card/metric-card';
import { StatePanel, UiState } from '../../shared/ui/state-panel/state-panel';
import { StatusTag } from '../../shared/ui/status-tag/status-tag';
import { parseSessionRouteQuery, serializeSessionRouteParams } from '../telemetry-query-state';

interface SessionMetric {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly icon: string;
  readonly tone: MetricTone;
}

interface MetadataEntry {
  readonly key: string;
  readonly value: string;
}

const CATEGORY_OPTIONS: readonly TimelineEventCategory[] = [
  'lifecycle',
  'area',
  'encounter',
  'combat',
  'death',
  'boss',
  'performance',
  'error',
];

@Component({
  selector: 'app-session-detail-page',
  imports: [
    ButtonModule,
    EventCategoryTag,
    MetricCard,
    RouterLink,
    SkeletonModule,
    StatePanel,
    StatusTag,
    TagModule,
    TooltipModule,
  ],
  templateUrl: './session-detail-page.html',
})
export class SessionDetailPage implements OnInit {
  private readonly api = inject(TelemetryApiClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly integerFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

  protected readonly sessionId = this.route.snapshot.paramMap.get('sessionId') ?? '';
  protected readonly returnQueryParams = serializeSessionRouteParams(
    parseSessionRouteQuery(this.route.snapshot.queryParamMap),
  );
  protected readonly viewState = signal<UiState>('loading');
  protected readonly error = signal<ApiErrorState | null>(null);
  protected readonly detail = signal<SessionDetailResponse | null>(null);
  protected readonly timeline = signal<SessionTimelineResponse | null>(null);
  protected readonly selectedCategories = signal<readonly TimelineEventCategory[]>([
    ...CATEGORY_OPTIONS,
  ]);
  protected readonly selectedEvent = signal<TimelineEventResponse | null>(null);
  protected readonly drawerVisible = signal(false);

  protected readonly metrics = computed(() => {
    const detail = this.detail();
    return detail === null ? [] : this.buildMetrics(detail);
  });

  protected readonly filteredEvents = computed(() => {
    const timeline = this.timeline();
    const selected = new Set(this.selectedCategories());
    return timeline === null
      ? []
      : timeline.events.filter((telemetryEvent) => selected.has(telemetryEvent.category));
  });

  protected readonly categorySummaries = computed(() =>
    CATEGORY_OPTIONS.map((category) => ({
      category,
      count:
        this.timeline()?.events.filter((telemetryEvent) => telemetryEvent.category === category)
          .length ?? 0,
    })),
  );

  protected readonly selectedEventMetadata = computed(() => {
    const telemetryEvent = this.selectedEvent();
    return telemetryEvent === null ? [] : this.metadataEntries(telemetryEvent);
  });

  ngOnInit(): void {
    this.loadSession();
  }

  protected retry(): void {
    this.loadSession();
  }

  protected isCategorySelected(category: TimelineEventCategory): boolean {
    return this.selectedCategories().includes(category);
  }

  protected toggleCategory(category: TimelineEventCategory, checked: boolean): void {
    const current = this.selectedCategories();
    const next = checked
      ? [...current.filter((item) => item !== category), category]
      : current.filter((item) => item !== category);

    this.selectedCategories.set(CATEGORY_OPTIONS.filter((option) => next.includes(option)));
  }

  protected openEvent(telemetryEvent: TimelineEventResponse): void {
    this.selectedEvent.set(telemetryEvent);
    this.drawerVisible.set(true);
  }

  protected closeDrawer(): void {
    this.drawerVisible.set(false);
  }

  protected formatCount(value: number): string {
    return this.integerFormatter.format(value);
  }

  protected formatDuration(seconds: number): string {
    if (seconds < 60) {
      return `${this.formatCount(seconds)} sec`;
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes < 60) {
      return remainingSeconds === 0
        ? `${this.formatCount(minutes)} min`
        : `${this.formatCount(minutes)} min ${this.formatCount(remainingSeconds)} sec`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return remainingMinutes === 0
      ? `${this.formatCount(hours)} hr`
      : `${this.formatCount(hours)} hr ${this.formatCount(remainingMinutes)} min`;
  }

  protected formatDate(value: string): string {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(value));
  }

  protected eventAnchorId(telemetryEvent: TimelineEventResponse): string {
    return `event-${telemetryEvent.sequenceId}`;
  }

  protected eventAnchorHref(telemetryEvent: TimelineEventResponse): string {
    return `#${this.eventAnchorId(telemetryEvent)}`;
  }

  private loadSession(): void {
    this.viewState.set('loading');
    this.error.set(null);
    this.closeDrawer();

    forkJoin({
      detail: this.api.getSessionDetail(this.sessionId),
      timeline: this.api.getSessionTimeline(this.sessionId),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ detail, timeline }) => {
          this.detail.set(detail);
          this.timeline.set(timeline);
          this.selectedEvent.set(null);
          this.viewState.set(timeline.events.length === 0 ? 'empty' : 'ready');
        },
        error: (error: unknown) => {
          this.detail.set(null);
          this.timeline.set(null);
          this.selectedEvent.set(null);
          this.error.set(normalizeApiError(error));
          this.viewState.set('error');
        },
      });
  }

  private buildMetrics(detail: SessionDetailResponse): readonly SessionMetric[] {
    const summary = detail.summary;

    return [
      {
        label: 'Duration',
        value: this.formatDuration(summary.durationSeconds),
        detail: `${this.formatDate(summary.startedAt)} to ${this.formatDate(summary.endedAt)}`,
        icon: 'pi pi-clock',
        tone: 'info',
      },
      {
        label: 'Combat',
        value: this.formatCount(summary.killCount),
        detail: `${this.formatCount(summary.deathCount)} deaths, ${this.formatCount(
          summary.bossEventCount,
        )} boss events`,
        icon: 'pi pi-bolt',
        tone: summary.deathCount > 0 ? 'warn' : 'good',
      },
      {
        label: 'Diagnostics',
        value: this.formatCount(summary.errorCount),
        detail: `${this.formatCount(summary.longFrameCount)} long frames`,
        icon: 'pi pi-exclamation-triangle',
        tone: summary.errorCount > 0 ? 'danger' : 'good',
      },
      {
        label: 'Events',
        value: this.formatCount(summary.eventCount),
        detail: `${this.formatCount(summary.energyCollected)} energy collected`,
        icon: 'pi pi-list',
        tone: 'info',
      },
    ];
  }

  private metadataEntries(telemetryEvent: TimelineEventResponse): readonly MetadataEntry[] {
    return Object.entries(telemetryEvent.metadata)
      .map(([key, value]) => ({ key, value }))
      .sort((left, right) => left.key.localeCompare(right.key));
  }
}

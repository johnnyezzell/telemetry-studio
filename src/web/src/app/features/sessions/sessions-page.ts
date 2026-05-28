import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { PaginatorModule } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

import { normalizeApiError, ApiErrorState } from '../../shared/api/api-error';
import { SessionListResponse, SessionSummaryResponse } from '../../shared/api/api-contracts';
import { TelemetryApiClient } from '../../shared/api/api-client';
import { FilterBar, FilterChip } from '../../shared/ui/filter-bar/filter-bar';
import { StatePanel, UiState } from '../../shared/ui/state-panel/state-panel';
import { StatusTag } from '../../shared/ui/status-tag/status-tag';
import {
  DEFAULT_PAGE,
  DEFAULT_SESSION_DIRECTION,
  DEFAULT_SESSION_SORT,
  SessionFilterDraft,
  SessionRouteQuery,
  SessionSortField,
  defaultSessionFilterDraft,
  parseSessionFilterDraft,
  parseSessionRouteQuery,
  serializeSessionRouteParams,
  sessionDraftToQuery,
  sessionFilterChips,
} from '../telemetry-query-state';

interface SelectOption<T> {
  readonly label: string;
  readonly value: T;
}

interface PageChangeEvent {
  readonly first?: number;
  readonly rows?: number;
}

@Component({
  selector: 'app-sessions-page',
  imports: [
    ButtonModule,
    DatePickerModule,
    FilterBar,
    FormsModule,
    InputNumberModule,
    InputTextModule,
    PaginatorModule,
    RouterLink,
    SelectModule,
    SkeletonModule,
    StatePanel,
    StatusTag,
    TableModule,
    TagModule,
    TooltipModule,
  ],
  templateUrl: './sessions-page.html',
})
export class SessionsPage implements OnInit {
  private readonly api = inject(TelemetryApiClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly integerFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

  protected sessionFilters: SessionFilterDraft = defaultSessionFilterDraft();
  protected readonly viewState = signal<UiState>('loading');
  protected readonly error = signal<ApiErrorState | null>(null);
  protected readonly activeFilters = signal<readonly FilterChip[]>([]);
  protected readonly currentQuery = signal<SessionRouteQuery>({
    page: DEFAULT_PAGE,
    pageSize: 25,
    sort: DEFAULT_SESSION_SORT,
    direction: DEFAULT_SESSION_DIRECTION,
  });
  protected readonly sessionList = signal<SessionListResponse | null>(null);
  protected readonly sessionItems = signal<SessionSummaryResponse[]>([]);

  protected readonly pageSizeOptions: number[] = [10, 25, 50];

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

  protected readonly booleanOptions: SelectOption<boolean>[] = [
    { label: 'Yes', value: true },
    { label: 'No', value: false },
  ];

  ngOnInit(): void {
    this.sessionFilters = parseSessionFilterDraft(this.route.snapshot.queryParamMap);
    this.applySessionQuery(parseSessionRouteQuery(this.route.snapshot.queryParamMap));
  }

  protected applyFilters(): void {
    this.applySessionQuery(
      sessionDraftToQuery(this.sessionFilters, {
        ...this.currentQuery(),
        page: DEFAULT_PAGE,
      }),
    );
  }

  protected resetFilters(): void {
    this.sessionFilters = defaultSessionFilterDraft();
    this.applySessionQuery(
      sessionDraftToQuery(this.sessionFilters, {
        page: DEFAULT_PAGE,
        pageSize: this.currentQuery().pageSize,
        sort: DEFAULT_SESSION_SORT,
        direction: DEFAULT_SESSION_DIRECTION,
      }),
    );
  }

  protected retry(): void {
    this.loadSessions(this.currentQuery());
  }

  protected pageChanged(event: PageChangeEvent): void {
    const pageSize = event.rows ?? this.currentQuery().pageSize;
    const first = event.first ?? 0;
    const nextPage = Math.floor(first / pageSize) + 1;

    this.applySessionQuery({
      ...this.currentQuery(),
      page: nextPage,
      pageSize,
    });
  }

  protected changeSort(sort: SessionSortField): void {
    const current = this.currentQuery();
    const direction = current.sort === sort && current.direction === 'asc' ? 'desc' : 'asc';

    this.applySessionQuery({
      ...current,
      page: DEFAULT_PAGE,
      sort,
      direction,
    });
  }

  protected sortIcon(sort: SessionSortField): string {
    const current = this.currentQuery();
    const direction = current.sort === sort ? current.direction : 'none';
    return `pi pi-sort-${direction}`;
  }

  protected formatCount(value: number): string {
    return this.integerFormatter.format(value);
  }

  protected formatMinutes(seconds: number): string {
    return `${this.integerFormatter.format(Math.round(seconds / 60))} min`;
  }

  protected formatDate(value: string): string {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(value));
  }

  protected pageFirst(): number {
    const query = this.currentQuery();
    return (query.page - 1) * query.pageSize;
  }

  protected sessionQueryParams(
    session: SessionSummaryResponse,
  ): Record<string, string | number | boolean> {
    return {
      ...serializeSessionRouteParams(this.currentQuery()),
      session: session.sessionId,
    };
  }

  protected rowSeverity(session: SessionSummaryResponse): 'success' | 'warn' | 'danger' | 'info' {
    if (session.errorCount > 0) {
      return 'danger';
    }

    if (session.deathCount > 0) {
      return 'warn';
    }

    return session.longFrameCount > 0 ? 'info' : 'success';
  }

  private applySessionQuery(query: SessionRouteQuery): void {
    this.currentQuery.set(query);
    this.activeFilters.set(sessionFilterChips(query));
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: serializeSessionRouteParams(query),
    });
    this.loadSessions(query);
  }

  private loadSessions(query: SessionRouteQuery): void {
    this.viewState.set('loading');
    this.error.set(null);

    this.api
      .getSessions(query)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.sessionList.set(response);
          this.sessionItems.set([...response.items]);
          this.viewState.set(response.totalCount === 0 ? 'empty' : 'ready');
        },
        error: (error: unknown) => {
          this.sessionList.set(null);
          this.sessionItems.set([]);
          this.error.set(normalizeApiError(error));
          this.viewState.set('error');
        },
      });
  }
}

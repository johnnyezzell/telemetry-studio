import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

import { normalizeApiError, ApiErrorState } from '../../shared/api/api-error';
import {
  PlayerDetailResponse,
  PlayerIdentityResponse,
  SessionListResponse,
  SessionSummaryResponse,
} from '../../shared/api/api-contracts';
import { TelemetryApiClient } from '../../shared/api/api-client';
import { MetricCard, MetricTone } from '../../shared/ui/metric-card/metric-card';
import { StatePanel, UiState } from '../../shared/ui/state-panel/state-panel';
import { StatusTag } from '../../shared/ui/status-tag/status-tag';

interface PlayerRosterRow {
  readonly player: PlayerIdentityResponse;
  readonly sessionCount: number;
  readonly totalPlaytimeSeconds: number;
  readonly lastPlayedAt: string;
  readonly killCount: number;
  readonly deathCount: number;
  readonly errorCount: number;
  readonly longFrameCount: number;
}

interface PlayerMetric {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly icon: string;
  readonly tone: MetricTone;
}

@Component({
  selector: 'app-players-page',
  imports: [
    ButtonModule,
    MetricCard,
    RouterLink,
    SkeletonModule,
    StatePanel,
    StatusTag,
    TableModule,
    TagModule,
    TooltipModule,
  ],
  templateUrl: './players-page.html',
})
export class PlayersPage implements OnInit {
  private readonly api = inject(TelemetryApiClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly integerFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

  protected readonly viewState = signal<UiState>('loading');
  protected readonly error = signal<ApiErrorState | null>(null);
  protected readonly sessions = signal<SessionSummaryResponse[]>([]);
  protected readonly selectedPlayer = signal<PlayerDetailResponse | null>(null);
  protected readonly playerId = this.route.snapshot.paramMap.get('playerId');

  protected readonly roster = computed(() => this.buildRoster(this.sessions()));
  protected readonly selectedPlayerSessions = computed(() => [
    ...(this.selectedPlayer()?.sessions ?? []),
  ]);
  protected readonly metrics = computed(() => {
    const player = this.selectedPlayer();
    return player === null ? [] : this.buildMetrics(player);
  });

  ngOnInit(): void {
    this.loadPlayers();
  }

  protected retry(): void {
    this.loadPlayers();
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

  private loadPlayers(): void {
    this.viewState.set('loading');
    this.error.set(null);

    if (this.playerId === null) {
      this.api
        .getSessions({ page: 1, pageSize: 100, sort: 'startedAt', direction: 'desc' })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            this.applySessionList(response);
            this.selectedPlayer.set(null);
          },
          error: (error: unknown) => this.applyError(error),
        });
      return;
    }

    forkJoin({
      sessions: this.api.getSessions({
        page: 1,
        pageSize: 100,
        sort: 'startedAt',
        direction: 'desc',
      }),
      player: this.api.getPlayerDetail(this.playerId),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ sessions, player }) => {
          this.applySessionList(sessions);
          this.selectedPlayer.set(player);
        },
        error: (error: unknown) => this.applyError(error),
      });
  }

  private applySessionList(response: SessionListResponse): void {
    this.sessions.set([...response.items]);
    this.viewState.set(response.totalCount === 0 ? 'empty' : 'ready');
  }

  private applyError(error: unknown): void {
    this.sessions.set([]);
    this.selectedPlayer.set(null);
    this.error.set(normalizeApiError(error));
    this.viewState.set('error');
  }

  private buildRoster(sessions: readonly SessionSummaryResponse[]): PlayerRosterRow[] {
    const players = new Map<string, PlayerRosterRow>();

    for (const session of sessions) {
      const current = players.get(session.player.lookupId);

      players.set(session.player.lookupId, {
        player: session.player,
        sessionCount: (current?.sessionCount ?? 0) + 1,
        totalPlaytimeSeconds: (current?.totalPlaytimeSeconds ?? 0) + session.durationSeconds,
        lastPlayedAt:
          current === undefined || new Date(session.startedAt) > new Date(current.lastPlayedAt)
            ? session.startedAt
            : current.lastPlayedAt,
        killCount: (current?.killCount ?? 0) + session.killCount,
        deathCount: (current?.deathCount ?? 0) + session.deathCount,
        errorCount: (current?.errorCount ?? 0) + session.errorCount,
        longFrameCount: (current?.longFrameCount ?? 0) + session.longFrameCount,
      });
    }

    return [...players.values()].sort(
      (left, right) =>
        new Date(right.lastPlayedAt).getTime() - new Date(left.lastPlayedAt).getTime() ||
        left.player.displayName.localeCompare(right.player.displayName),
    );
  }

  private buildMetrics(player: PlayerDetailResponse): readonly PlayerMetric[] {
    return [
      {
        label: 'Playtime',
        value: this.formatMinutes(player.totalPlaytimeSeconds),
        detail: `${this.formatCount(player.sessionCount)} sessions, last ${this.formatDate(
          player.lastPlayedAt,
        )}`,
        icon: 'pi pi-clock',
        tone: 'info',
      },
      {
        label: 'Combat',
        value: this.formatCount(player.killCount),
        detail: `${this.formatCount(player.deathCount)} deaths`,
        icon: 'pi pi-bolt',
        tone: player.deathCount > 0 ? 'warn' : 'good',
      },
      {
        label: 'Diagnostics',
        value: this.formatCount(player.errorCount),
        detail: `${this.formatCount(player.longFrameCount)} long frames`,
        icon: 'pi pi-exclamation-triangle',
        tone: player.errorCount > 0 ? 'danger' : 'good',
      },
      {
        label: 'Anomalies',
        value: this.formatCount(player.recentAnomalies.length),
        detail: player.identifierPolicy.message,
        icon: 'pi pi-shield',
        tone: 'good',
      },
    ];
  }
}

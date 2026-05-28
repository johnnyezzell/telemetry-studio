import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AreaPacingResponse, DeathSourcesResponse } from '../../shared/api/api-contracts';
import { DesignInsightsPage } from './design-insights-page';

interface DesignHarness {
  designFilters: {
    from: Date | null;
    to: Date | null;
    build: string | null;
    platform: string | null;
    area: string | null;
  };
  areaRows(): readonly unknown[];
  bossRows(): readonly unknown[];
  applyFilters(): void;
  resetFilters(): void;
  retry(): void;
}

describe('DesignInsightsPage', () => {
  function setup(queryParams: Record<string, string> = {}): {
    fixture: ComponentFixture<DesignInsightsPage>;
    http: HttpTestingController;
    router: Router;
  } {
    TestBed.configureTestingModule({
      imports: [DesignInsightsPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(queryParams),
            },
          },
        },
      ],
    });

    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);

    const fixture = TestBed.createComponent(DesignInsightsPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    return { fixture, http, router };
  }

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('loads pacing, drop-off, combat, and boss summaries', () => {
    const { fixture, http } = setup();
    const component = fixture.componentInstance as unknown as DesignHarness;

    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        '[aria-label="Design insights loading"]',
      ),
    ).not.toBeNull();
    expect(component.areaRows()).toEqual([]);
    expect(component.bossRows()).toEqual([]);
    flushDesign(http);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Design Insights');
    expect(compiled.textContent).toContain('Area Pacing Comparison');
    expect(compiled.textContent).toContain('Void Garden');
    expect(compiled.textContent).toContain('Drop-Off Indicators');
    expect(compiled.textContent).toContain('Death Sources');
    expect(compiled.textContent).toContain('Enemy Kill Breakdown');
    expect(compiled.textContent).toContain('Boss Event Summaries');
    expect(compiled.textContent).toContain('Dread Halo');
  });

  it('applies and resets design filters through URL state', () => {
    const { fixture, http, router } = setup();
    flushDesign(http);

    const component = fixture.componentInstance as unknown as DesignHarness;
    component.designFilters = {
      from: new Date(2026, 4, 2),
      to: null,
      build: 'v0.6.1-alpha',
      platform: 'linux',
      area: 'Dread Halo',
    };
    component.applyFilters();

    flushDesign(
      http,
      '?from=2026-05-02T00:00:00.000Z&build=v0.6.1-alpha&platform=linux&area=Dread%20Halo',
    );
    fixture.detectChanges();

    expect(router.navigate).toHaveBeenCalledWith([], {
      relativeTo: TestBed.inject(ActivatedRoute),
      queryParams: {
        from: '2026-05-02T00:00:00.000Z',
        build: 'v0.6.1-alpha',
        platform: 'linux',
        area: 'Dread Halo',
      },
    });
    expect(fixture.nativeElement.textContent).toContain('v0.6.1-alpha');

    component.resetFilters();
    flushDesign(http);
  });

  it('starts from route params and renders empty and error states', () => {
    const { fixture, http } = setup({ area: 'The Belt' });

    flushDesign(http, '?area=The%20Belt', {
      pacing: { range: emptyRange, areas: [], dropOffs: [] },
      deathSources: { range: emptyRange, deathSources: [], enemyKills: [], bosses: [] },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No design insight rows');

    (fixture.componentInstance as unknown as DesignHarness).retry();
    http.expectOne('/api/design/death-sources?area=The%20Belt').flush({
      range: emptyRange,
      deathSources: [],
      enemyKills: [],
      bosses: [],
    });
    http.expectOne('/api/design/area-pacing?area=The%20Belt').flush('Unavailable', {
      status: 503,
      statusText: 'Service Unavailable',
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('API request failed');
  });

  it('normalizes blank route filters', () => {
    const { fixture, http } = setup({ area: '   ' });

    flushDesign(http);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Area Pacing Comparison');
  });
});

function flushDesign(
  http: HttpTestingController,
  query = '',
  responses: {
    readonly pacing?: AreaPacingResponse;
    readonly deathSources?: DeathSourcesResponse;
  } = {},
): void {
  http.expectOne(`/api/design/area-pacing${query}`).flush(responses.pacing ?? pacingResponse());
  http
    .expectOne(`/api/design/death-sources${query}`)
    .flush(responses.deathSources ?? deathSourcesResponse());
}

function pacingResponse(): AreaPacingResponse {
  return {
    range: emptyRange,
    areas: [
      {
        area: 'Void Garden',
        sessionCount: 1,
        completionCount: 1,
        averageCompletionSeconds: 238,
        averageSegmentSeconds: 296,
        deathCount: 1,
        errorCount: 1,
        longFrameCount: 1,
      },
    ],
    dropOffs: [
      {
        area: 'Void Garden',
        sessionCount: 1,
        endedHereCount: 1,
        dropOffRate: 1,
      },
    ],
  };
}

function deathSourcesResponse(): DeathSourcesResponse {
  return {
    range: emptyRange,
    deathSources: [{ source: 'VoidBloom', deathCount: 1, sessionCount: 1 }],
    enemyKills: [{ enemyType: 'SporeBat', killCount: 1, energyDropped: 4 }],
    bosses: [
      {
        bossName: 'Dread Halo',
        eventCount: 4,
        defeatedCount: 1,
        averageDefeatSeconds: 208,
        damageTotal: 45,
      },
    ],
  };
}

const emptyRange = {
  from: null,
  to: null,
  generatedAt: '2026-05-27T00:00:00Z',
  timeZone: 'UTC',
};

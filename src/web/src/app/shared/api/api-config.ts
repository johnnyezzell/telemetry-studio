import { InjectionToken } from '@angular/core';

export interface TelemetryApiConfig {
  readonly baseUrl: string;
  readonly datasetLabel: string;
  readonly environmentLabel: string;
}

export const DEFAULT_TELEMETRY_API_CONFIG: TelemetryApiConfig = {
  baseUrl: '/api',
  datasetLabel: 'Seeded public sample',
  environmentLabel: 'Local API',
};

export const TELEMETRY_API_CONFIG = new InjectionToken<TelemetryApiConfig>(
  'Telemetry Studio API configuration',
  {
    providedIn: 'root',
    factory: () => DEFAULT_TELEMETRY_API_CONFIG,
  },
);

export function joinApiPath(baseUrl: string, path: string): string {
  const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  return `${normalizedBaseUrl}${normalizedPath}`;
}

import { DEFAULT_TELEMETRY_API_CONFIG, joinApiPath, TELEMETRY_API_CONFIG } from './api-config';

describe('api config', () => {
  it('defaults to the local seeded API boundary', () => {
    expect(DEFAULT_TELEMETRY_API_CONFIG).toEqual({
      baseUrl: '/api',
      datasetLabel: 'Seeded public sample',
      environmentLabel: 'Local API',
    });
    expect(TELEMETRY_API_CONFIG.toString()).toContain('Telemetry Studio API configuration');
  });

  it('joins API paths with or without slashes', () => {
    expect(joinApiPath('/api', 'health')).toBe('/api/health');
    expect(joinApiPath('/api/', '/health')).toBe('/api/health');
  });
});

import { HttpErrorResponse } from '@angular/common/http';

import { normalizeApiError } from './api-error';

describe('normalizeApiError', () => {
  it('normalizes unavailable API responses', () => {
    const error = normalizeApiError(
      new HttpErrorResponse({
        status: 0,
        url: '/api/health',
        error: '   ',
      }),
    );

    expect(error.title).toBe('API unavailable');
    expect(error.statusCode).toBeUndefined();
    expect(error.retriable).toBeTrue();
    expect(error.message).toContain('/api/health');
  });

  it('normalizes problem details payloads', () => {
    const error = normalizeApiError(
      new HttpErrorResponse({
        status: 404,
        error: {
          title: 'Missing session',
          detail: 'sample-session was not found.',
        },
      }),
    );

    expect(error).toEqual({
      title: 'API request failed',
      message: 'Missing session: sample-session was not found.',
      statusCode: 404,
      retriable: false,
    });
  });

  it('uses detail-only problem payloads', () => {
    const error = normalizeApiError(
      new HttpErrorResponse({
        status: 400,
        error: {
          title: '',
          detail: 'Sort is invalid.',
        },
      }),
    );

    expect(error.message).toBe('Sort is invalid.');
    expect(error.retriable).toBeFalse();
  });

  it('normalizes retriable server errors from text payloads', () => {
    const error = normalizeApiError(
      new HttpErrorResponse({
        status: 503,
        error: 'Database unavailable',
      }),
    );

    expect(error).toEqual({
      title: 'API request failed',
      message: 'Database unavailable',
      statusCode: 503,
      retriable: true,
    });
  });

  it('falls back when HTTP payloads are not readable', () => {
    const numberPayloadError = normalizeApiError(
      new HttpErrorResponse({
        status: 418,
        statusText: 'No telemetry',
        url: '/api/sessions',
        error: 42,
      }),
    );

    expect(numberPayloadError.message).toContain('/api/sessions');
    expect(numberPayloadError.statusCode).toBe(418);
    expect(numberPayloadError.retriable).toBeFalse();

    const objectPayloadError = normalizeApiError(
      new HttpErrorResponse({
        status: 422,
        url: '/api/overview',
        error: {
          title: 123,
          detail: '',
        },
      }),
    );

    expect(objectPayloadError.message).toContain('/api/overview');
    expect(objectPayloadError.statusCode).toBe(422);
    expect(objectPayloadError.retriable).toBeFalse();
  });

  it('normalizes Error instances and unknown values', () => {
    expect(normalizeApiError(new Error('Mapper failed'))).toEqual({
      title: 'Unexpected error',
      message: 'Mapper failed',
      retriable: false,
    });

    expect(normalizeApiError({ failed: true })).toEqual({
      title: 'Unexpected error',
      message: 'Telemetry Studio could not read the API response.',
      retriable: false,
    });
  });
});

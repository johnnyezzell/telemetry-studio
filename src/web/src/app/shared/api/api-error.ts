import { HttpErrorResponse } from '@angular/common/http';

export interface ApiErrorState {
  readonly title: string;
  readonly message: string;
  readonly statusCode?: number;
  readonly retriable: boolean;
}

const FALLBACK_MESSAGE = 'Telemetry Studio could not read the API response.';

export function normalizeApiError(error: unknown): ApiErrorState {
  if (error instanceof HttpErrorResponse) {
    const message = extractProblemMessage(error.error) ?? error.message;
    const statusCode = error.status === 0 ? undefined : error.status;

    return {
      title: error.status === 0 ? 'API unavailable' : 'API request failed',
      message,
      statusCode,
      retriable: error.status === 0 || error.status >= 500,
    };
  }

  if (error instanceof Error) {
    return {
      title: 'Unexpected error',
      message: error.message,
      retriable: false,
    };
  }

  return {
    title: 'Unexpected error',
    message: FALLBACK_MESSAGE,
    retriable: false,
  };
}

function extractProblemMessage(payload: unknown): string | undefined {
  if (typeof payload === 'string') {
    const trimmedPayload = payload.trim();
    return trimmedPayload.length === 0 ? undefined : trimmedPayload;
  }

  if (!isRecord(payload)) {
    return undefined;
  }

  const messageParts = [readString(payload, 'title'), readString(payload, 'detail')].filter(
    (part): part is string => part !== undefined,
  );

  return messageParts.length === 0 ? undefined : messageParts.join(': ');
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null;
}

function readString(record: Readonly<Record<string, unknown>>, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

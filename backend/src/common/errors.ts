import { HttpException, HttpStatus } from '@nestjs/common';
import type { ApiErrorBody } from '@curiosia/contracts';

/** Error with a stable `code` the frontend can branch on (see ApiErrorBody in contracts). */
export function apiError(status: HttpStatus, code: string, message = code): HttpException {
  const body: ApiErrorBody = { statusCode: status, code, message };
  return new HttpException(body, status);
}

/** Postgres error code, also when Drizzle wraps the driver error. */
export function pgCode(error: unknown): string | undefined {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code ?? e?.cause?.code;
}

import { HttpStatus, type PipeTransform } from '@nestjs/common';
import { z, type ZodType } from 'zod';
import { apiError } from './errors';

/** Validates and parses a request body: `@Body(new ZodBody(schema)) body: T`. */
export class ZodBody<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const details = result.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
      throw apiError(HttpStatus.BAD_REQUEST, 'invalid-body', details);
    }
    return result.data;
  }
}

/** Students are 6 to 17 years old (the platform's audience), checked against today's date. */
export const studentBirthYear = z
  .number()
  .int()
  .refine((y) => {
    const year = new Date().getFullYear();
    return y >= year - 17 && y <= year - 6;
  }, 'students must be 6 to 17 years old');

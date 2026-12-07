import { BadRequestError } from './errors.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Normalizes a YYYY-MM-DD string or Date into UTC midnight (00:00:00.000Z)
 * to avoid timezone-dependent off-by-one errors per TRD Section 12.2.
 */
export function toUtcDateOnly(input: string | Date): Date {
  if (input instanceof Date) {
    return new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(input.trim());
  if (!match) {
    throw new BadRequestError('Invalid date format. Expected YYYY-MM-DD', 'INVALID_DATE');
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestError('Invalid calendar date', 'INVALID_DATE');
  }
  return date;
}

/**
 * Inclusive rental day count: Start 10 Nov to End 13 Nov = 4 Days (TRD 12.2).
 */
export function calculateInclusiveDays(startDate: Date, endDate: Date): number {
  const start = toUtcDateOnly(startDate);
  const end = toUtcDateOnly(endDate);
  if (end.getTime() < start.getTime()) {
    throw new BadRequestError('End date cannot be before start date', 'INVALID_DATE_RANGE');
  }
  return Math.floor((end.getTime() - start.getTime()) / MS_PER_DAY) + 1;
}

/**
 * Enumerates every UTC midnight Date in [startDate, endDate] inclusive.
 */
export function enumerateUtcDays(startDate: Date, endDate: Date): Date[] {
  const start = toUtcDateOnly(startDate);
  const end = toUtcDateOnly(endDate);
  const days: Date[] = [];
  for (let ts = start.getTime(); ts <= end.getTime(); ts += MS_PER_DAY) {
    days.push(new Date(ts));
  }
  return days;
}

export function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  const as = toUtcDateOnly(aStart).getTime();
  const ae = toUtcDateOnly(aEnd).getTime();
  const bs = toUtcDateOnly(bStart).getTime();
  const be = toUtcDateOnly(bEnd).getTime();
  return as <= be && bs <= ae;
}

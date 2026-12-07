import { describe, expect, it } from 'vitest';
import { calculateRentalPricing } from '../src/services/pricing.service.js';
import { calculateInclusiveDays, enumerateUtcDays, rangesOverlap, toUtcDateOnly } from '../src/utils/dateUtils.js';

describe('Date & Rental Pricing Engine (TRD Section 12)', () => {
  it('counts inclusive rental days: 10 Nov to 13 Nov = 4 days', () => {
    const days = calculateInclusiveDays(toUtcDateOnly('2026-11-10'), toUtcDateOnly('2026-11-13'));
    expect(days).toBe(4);
  });

  it('enumerates inclusive UTC days without timezone drift', () => {
    const days = enumerateUtcDays(toUtcDateOnly('2026-11-10'), toUtcDateOnly('2026-11-13'));
    expect(days).toHaveLength(4);
    expect(days[0].toISOString()).toBe('2026-11-10T00:00:00.000Z');
    expect(days[3].toISOString()).toBe('2026-11-13T00:00:00.000Z');
  });

  it('detects overlapping date ranges', () => {
    expect(
      rangesOverlap(
        toUtcDateOnly('2026-11-10'),
        toUtcDateOnly('2026-11-13'),
        toUtcDateOnly('2026-11-13'),
        toUtcDateOnly('2026-11-15')
      )
    ).toBe(true);
    expect(
      rangesOverlap(
        toUtcDateOnly('2026-11-10'),
        toUtcDateOnly('2026-11-12'),
        toUtcDateOnly('2026-11-13'),
        toUtcDateOnly('2026-11-15')
      )
    ).toBe(false);
  });

  it('computes exact TRD Section 12.1 pricing breakdown in paise', () => {
    const product = {
      rental_price_per_day: 50000, // ₹500
      security_deposit: 100000, // ₹1,000
      cleaning_fee: 10000, // ₹100
      delivery_fee: 5000, // ₹50
      min_duration: 1,
      max_duration: 10,
      pickup_available: true,
      delivery_available: true,
    };

    const breakdown = calculateRentalPricing(
      product,
      toUtcDateOnly('2026-11-10'),
      toUtcDateOnly('2026-11-13'),
      'PICKUP'
    );

    expect(breakdown.rental_days).toBe(4);
    expect(breakdown.rental_amount).toBe(200000); // ₹2,000
    expect(breakdown.additional_charges).toBe(10000); // ₹100
    expect(breakdown.security_deposit).toBe(100000); // ₹1,000
    expect(breakdown.total_amount).toBe(310000); // ₹3,100
  });

  it('enforces min_duration and max_duration', () => {
    const product = {
      rental_price_per_day: 50000,
      security_deposit: 0,
      cleaning_fee: 0,
      delivery_fee: 0,
      min_duration: 3,
      max_duration: 5,
      pickup_available: true,
      delivery_available: false,
    };

    expect(() =>
      calculateRentalPricing(
        product,
        toUtcDateOnly('2026-11-10'),
        toUtcDateOnly('2026-11-11'),
        'PICKUP'
      )
    ).toThrow(/Minimum rental duration/);

    expect(() =>
      calculateRentalPricing(
        product,
        toUtcDateOnly('2026-11-10'),
        toUtcDateOnly('2026-11-16'),
        'PICKUP'
      )
    ).toThrow(/Maximum rental duration/);
  });
});

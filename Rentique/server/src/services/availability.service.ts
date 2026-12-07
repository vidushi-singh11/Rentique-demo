import type { ClientSession } from 'mongoose';
import { BookedDate } from '../models/BookedDate.model.js';
import { Product } from '../models/Product.model.js';
import { ConflictError, NotFoundError } from '../utils/errors.js';
import { enumerateUtcDays, rangesOverlap, toUtcDateOnly } from '../utils/dateUtils.js';

export async function getProductAvailability(productId: string) {
  const product = await Product.findById(productId).select('blocked_dates status').lean();
  if (!product) {
    throw new NotFoundError('Product not found', 'PRODUCT_NOT_FOUND');
  }

  const booked = await BookedDate.find({
    product_id: productId,
    date: { $gte: toUtcDateOnly(new Date()) },
  })
    .select('date -_id')
    .sort({ date: 1 })
    .lean();

  return {
    blocked_dates: product.blocked_dates,
    booked_dates: booked.map((b) => b.date),
  };
}

export async function checkDatesAvailable(
  productId: string,
  startDateInput: string | Date,
  endDateInput: string | Date
): Promise<{ available: boolean; reason?: string }> {
  const startDate = toUtcDateOnly(startDateInput);
  const endDate = toUtcDateOnly(endDateInput);

  const product = await Product.findById(productId).select('blocked_dates status').lean();
  if (!product) {
    throw new NotFoundError('Product not found', 'PRODUCT_NOT_FOUND');
  }
  if (product.status !== 'APPROVED') {
    return { available: false, reason: 'Product is not available for rent' };
  }

  const blockedOverlap = product.blocked_dates.some((b) =>
    rangesOverlap(startDate, endDate, b.start_date, b.end_date)
  );
  if (blockedOverlap) {
    return { available: false, reason: 'Selected dates are blocked by the lister' };
  }

  const bookedConflict = await BookedDate.findOne({
    product_id: productId,
    date: { $gte: startDate, $lte: endDate },
  }).lean();

  if (bookedConflict) {
    return { available: false, reason: 'Selected dates overlap with a confirmed rental' };
  }

  return { available: true };
}

export async function lockDatesForRental(
  productId: string,
  rentalId: string,
  startDate: Date,
  endDate: Date,
  session: ClientSession
): Promise<void> {
  const days = enumerateUtcDays(startDate, endDate);
  const docs = days.map((date) => ({
    product_id: productId,
    date,
    rental_id: rentalId,
  }));

  try {
    await BookedDate.insertMany(docs, { session, ordered: true });
  } catch (err) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    ) {
      throw new ConflictError(
        'Selected dates are already booked by another confirmed rental',
        'BOOKING_DATE_CONFLICT'
      );
    }
    throw err;
  }
}

export async function releaseDatesForRental(
  rentalId: string,
  session?: ClientSession
): Promise<void> {
  await BookedDate.deleteMany({ rental_id: rentalId }, session ? { session } : undefined);
}

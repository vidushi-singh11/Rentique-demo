import mongoose from 'mongoose';
import { Product } from '../models/Product.model.js';
import { RentalRequest, type RentalStatus } from '../models/RentalRequest.model.js';
import { ListerProfile } from '../models/ListerProfile.model.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../utils/errors.js';
import { toUtcDateOnly } from '../utils/dateUtils.js';
import { calculateRentalPricing } from './pricing.service.js';
import {
  checkDatesAvailable,
  lockDatesForRental,
  releaseDatesForRental,
} from './availability.service.js';
import { createNotification } from './notification.service.js';

const ALLOWED_TRANSITIONS: Record<RentalStatus, RentalStatus[]> = {
  REQUESTED: ['ACCEPTED', 'CONFIRMED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['AWAITING_PAYMENT', 'CONFIRMED', 'CANCELLED'],
  AWAITING_PAYMENT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['READY_FOR_PICKUP', 'IN_RENTAL', 'CANCELLED'],
  READY_FOR_PICKUP: ['IN_RENTAL', 'CANCELLED'],
  IN_RENTAL: ['RETURN_PENDING', 'COMPLETED', 'DISPUTED'],
  RETURN_PENDING: ['COMPLETED', 'DISPUTED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
  DISPUTED: ['COMPLETED'],
};

export async function estimateRental(input: {
  product_id: string;
  start_date: string;
  end_date: string;
  delivery_option: 'PICKUP' | 'DELIVERY';
}) {
  const product = await Product.findById(input.product_id).lean();
  if (!product || product.status !== 'APPROVED') {
    throw new NotFoundError('Product not found or unavailable', 'PRODUCT_NOT_FOUND');
  }

  const startDate = toUtcDateOnly(input.start_date);
  const endDate = toUtcDateOnly(input.end_date);
  const pricing = calculateRentalPricing(product, startDate, endDate, input.delivery_option);
  const availability = await checkDatesAvailable(input.product_id, startDate, endDate);

  return {
    ...pricing,
    available: availability.available,
    availability_reason: availability.reason,
  };
}

export async function createRentalRequest(
  renterId: string,
  input: {
    product_id: string;
    start_date: string;
    end_date: string;
    delivery_option: 'PICKUP' | 'DELIVERY';
    renter_note?: string;
  }
) {
  const product = await Product.findById(input.product_id).lean();
  if (!product || product.status !== 'APPROVED') {
    throw new NotFoundError('Product not found or unavailable', 'PRODUCT_NOT_FOUND');
  }

  const listerProfile = await ListerProfile.findById(product.lister_id).lean();
  if (!listerProfile) {
    throw new NotFoundError('Lister profile not found');
  }
  if (String(listerProfile.user_id) === renterId) {
    throw new BadRequestError('You cannot rent your own listing', 'SELF_RENTAL_FORBIDDEN');
  }

  const startDate = toUtcDateOnly(input.start_date);
  const endDate = toUtcDateOnly(input.end_date);
  const availability = await checkDatesAvailable(input.product_id, startDate, endDate);
  if (!availability.available) {
    throw new ConflictError(availability.reason || 'Dates unavailable', 'DATES_UNAVAILABLE');
  }

  const pricing = calculateRentalPricing(product, startDate, endDate, input.delivery_option);

  const rental = await RentalRequest.create({
    product_id: product._id,
    renter_id: renterId,
    lister_id: product.lister_id,
    start_date: startDate,
    end_date: endDate,
    rental_days: pricing.rental_days,
    daily_price_snapshot: pricing.daily_price_snapshot,
    rental_amount: pricing.rental_amount,
    security_deposit: pricing.security_deposit,
    additional_charges: pricing.additional_charges,
    total_amount: pricing.total_amount,
    delivery_option: input.delivery_option,
    renter_note: input.renter_note,
    status: 'REQUESTED',
  });

  await createNotification({
    userId: String(listerProfile.user_id),
    title: 'New Rental Request',
    message: `New rental request for "${product.title}" (${pricing.rental_days} days).`,
    type: 'RENTAL_REQUEST_NEW',
    referenceId: String(rental._id),
  });

  return rental;
}

export async function updateRentalStatus(
  rentalId: string,
  _actorUserId: string,
  actorListerProfileId: string | undefined,
  nextStatus: RentalStatus
) {
  const session = await mongoose.startSession();
  try {
    let updatedRental;
    await session.withTransaction(async () => {
      const rental = await RentalRequest.findById(rentalId).session(session);
      if (!rental) {
        throw new NotFoundError('Rental request not found', 'RENTAL_NOT_FOUND');
      }

      const isLister = actorListerProfileId && String(rental.lister_id) === actorListerProfileId;
      if (!isLister) {
        throw new ForbiddenError('Only the lister can update this rental status');
      }

      const allowed = ALLOWED_TRANSITIONS[rental.status] || [];
      if (!allowed.includes(nextStatus)) {
        throw new BadRequestError(
          `Cannot transition rental from ${rental.status} to ${nextStatus}`,
          'INVALID_STATUS_TRANSITION'
        );
      }

      if (nextStatus === 'CONFIRMED') {
        const avail = await checkDatesAvailable(
          String(rental.product_id),
          rental.start_date,
          rental.end_date
        );
        if (!avail.available) {
          throw new ConflictError(avail.reason || 'Dates unavailable', 'BOOKING_DATE_CONFLICT');
        }
        await lockDatesForRental(
          String(rental.product_id),
          String(rental._id),
          rental.start_date,
          rental.end_date,
          session
        );
      }

      if (nextStatus === 'COMPLETED') {
        await ListerProfile.findByIdAndUpdate(
          rental.lister_id,
          { $inc: { completed_rentals_count: 1 } },
          { session }
        );
      }

      rental.status = nextStatus;
      await rental.save({ session });
      updatedRental = rental;
    });

    if (updatedRental) {
      await createNotification({
        userId: String((updatedRental as typeof RentalRequest.prototype).renter_id),
        title: `Rental ${nextStatus}`,
        message: `Your rental request status changed to ${nextStatus}.`,
        type: 'RENTAL_STATUS_UPDATED',
        referenceId: rentalId,
      });
    }

    return updatedRental;
  } finally {
    await session.endSession();
  }
}

export async function cancelRental(
  rentalId: string,
  actorUserId: string,
  actorListerProfileId: string | undefined,
  reason?: string
) {
  const session = await mongoose.startSession();
  try {
    let cancelledRental;
    await session.withTransaction(async () => {
      const rental = await RentalRequest.findById(rentalId).session(session);
      if (!rental) {
        throw new NotFoundError('Rental request not found', 'RENTAL_NOT_FOUND');
      }

      const isRenter = String(rental.renter_id) === actorUserId;
      const isLister = actorListerProfileId && String(rental.lister_id) === actorListerProfileId;
      if (!isRenter && !isLister) {
        throw new ForbiddenError('Not authorized to cancel this rental');
      }

      if (!ALLOWED_TRANSITIONS[rental.status]?.includes('CANCELLED')) {
        throw new BadRequestError(
          `Cannot cancel rental in status ${rental.status}`,
          'CANNOT_CANCEL'
        );
      }

      await releaseDatesForRental(String(rental._id), session);
      rental.status = 'CANCELLED';
      rental.cancellation_reason = reason;
      await rental.save({ session });
      cancelledRental = rental;
    });

    return cancelledRental;
  } finally {
    await session.endSession();
  }
}

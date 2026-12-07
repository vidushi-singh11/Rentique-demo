import type { IProduct } from '../models/Product.model.js';
import { BadRequestError } from '../utils/errors.js';
import { calculateInclusiveDays } from '../utils/dateUtils.js';

export interface PricingBreakdown {
  rental_days: number;
  daily_price_snapshot: number;
  rental_amount: number;
  cleaning_fee: number;
  delivery_fee: number;
  additional_charges: number;
  security_deposit: number;
  total_amount: number;
}

export function calculateRentalPricing(
  product: Pick<
    IProduct,
    | 'rental_price_per_day'
    | 'security_deposit'
    | 'cleaning_fee'
    | 'delivery_fee'
    | 'min_duration'
    | 'max_duration'
    | 'delivery_available'
    | 'pickup_available'
  >,
  startDate: Date,
  endDate: Date,
  deliveryOption: 'PICKUP' | 'DELIVERY' = 'PICKUP'
): PricingBreakdown {
  if (deliveryOption === 'DELIVERY' && !product.delivery_available) {
    throw new BadRequestError('Delivery is not available for this product', 'DELIVERY_UNAVAILABLE');
  }
  if (deliveryOption === 'PICKUP' && !product.pickup_available) {
    throw new BadRequestError('Pickup is not available for this product', 'PICKUP_UNAVAILABLE');
  }

  const rentalDays = calculateInclusiveDays(startDate, endDate);
  if (rentalDays < product.min_duration) {
    throw new BadRequestError(
      `Minimum rental duration is ${product.min_duration} day(s)`,
      'BELOW_MIN_DURATION'
    );
  }
  if (product.max_duration && rentalDays > product.max_duration) {
    throw new BadRequestError(
      `Maximum rental duration is ${product.max_duration} day(s)`,
      'EXCEEDS_MAX_DURATION'
    );
  }

  const dailyPrice = product.rental_price_per_day;
  const rentalAmount = dailyPrice * rentalDays;
  const cleaningFee = product.cleaning_fee || 0;
  const deliveryFee = deliveryOption === 'DELIVERY' ? product.delivery_fee || 0 : 0;
  const additionalCharges = cleaningFee + deliveryFee;
  const securityDeposit = product.security_deposit || 0;
  const totalAmount = rentalAmount + additionalCharges + securityDeposit;

  return {
    rental_days: rentalDays,
    daily_price_snapshot: dailyPrice,
    rental_amount: rentalAmount,
    cleaning_fee: cleaningFee,
    delivery_fee: deliveryFee,
    additional_charges: additionalCharges,
    security_deposit: securityDeposit,
    total_amount: totalAmount,
  };
}

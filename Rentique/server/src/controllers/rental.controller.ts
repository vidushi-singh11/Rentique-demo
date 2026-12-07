import type { NextFunction, Request, Response } from 'express';
import { RentalRequest } from '../models/RentalRequest.model.js';
import { Inquiry } from '../models/Inquiry.model.js';
import { Product } from '../models/Product.model.js';
import { ListerProfile } from '../models/ListerProfile.model.js';
import * as rentalService from '../services/rental.service.js';
import { createNotification } from '../services/notification.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';

export async function estimate(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await rentalService.estimateRental(req.body);
    return sendSuccess(res, result, 'Rental estimate calculated');
  } catch (err) {
    next(err);
  }
}

export async function createRental(req: Request, res: Response, next: NextFunction) {
  try {
    const rental = await rentalService.createRentalRequest(req.user!.id, req.body);
    return sendSuccess(res, rental, 'Rental request submitted', 201);
  } catch (err) {
    next(err);
  }
}

export async function myRequests(req: Request, res: Response, next: NextFunction) {
  try {
    const rentals = await RentalRequest.find({ renter_id: req.user!.id })
      .populate('product_id', 'title images rental_price_per_day city')
      .populate('lister_id', 'business_name public_location')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, rentals, 'Renter requests retrieved');
  } catch (err) {
    next(err);
  }
}

export async function myListingRequests(req: Request, res: Response, next: NextFunction) {
  try {
    const rentals = await RentalRequest.find({ lister_id: req.user!.listerProfileId })
      .populate('product_id', 'title images rental_price_per_day')
      .populate('renter_id', 'full_name city avatar_url')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, rentals, 'Lister rental requests retrieved');
  } catch (err) {
    next(err);
  }
}

export async function getRentalById(req: Request, res: Response, next: NextFunction) {
  try {
    const rental = await RentalRequest.findById(req.params.id)
      .populate('product_id', 'title images city public_location')
      .populate('renter_id', 'full_name city avatar_url')
      .populate('lister_id', 'business_name public_location')
      .lean();
    if (!rental) throw new NotFoundError('Rental request not found');

    const isRenter = String(rental.renter_id._id) === req.user!.id;
    const isLister =
      req.user!.listerProfileId && String(rental.lister_id._id) === req.user!.listerProfileId;
    if (!isRenter && !isLister) {
      throw new ForbiddenError('Not authorized to view this rental');
    }

    return sendSuccess(res, rental);
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await rentalService.updateRentalStatus(
      String(req.params.id),
      req.user!.id,
      req.user!.listerProfileId,
      req.body.status
    );
    return sendSuccess(res, updated, 'Rental status updated');
  } catch (err) {
    next(err);
  }
}

export async function cancel(req: Request, res: Response, next: NextFunction) {
  try {
    const cancelled = await rentalService.cancelRental(
      String(req.params.id),
      req.user!.id,
      req.user!.listerProfileId,
      req.body.reason
    );
    return sendSuccess(res, cancelled, 'Rental cancelled');
  } catch (err) {
    next(err);
  }
}

export async function createInquiry(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await Product.findById(req.body.product_id).lean();
    if (!product || product.status !== 'APPROVED') {
      throw new NotFoundError('Product not found');
    }
    const lister = await ListerProfile.findById(product.lister_id).lean();
    if (!lister) throw new NotFoundError('Lister not found');

    const inquiry = await Inquiry.create({
      product_id: product._id,
      renter_id: req.user!.id,
      lister_id: product.lister_id,
      start_date: req.body.start_date,
      end_date: req.body.end_date,
      delivery_option: req.body.delivery_option,
      message: req.body.message,
    });

    await createNotification({
      userId: String(lister.user_id),
      title: 'New Product Inquiry',
      message: `A renter inquired about "${product.title}".`,
      type: 'INQUIRY_NEW',
      referenceId: String(inquiry._id),
    });

    return sendSuccess(res, inquiry, 'Inquiry sent', 201);
  } catch (err) {
    next(err);
  }
}

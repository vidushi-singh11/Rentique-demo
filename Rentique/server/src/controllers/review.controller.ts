import type { NextFunction, Request, Response } from 'express';
import { Review } from '../models/Review.model.js';
import { RentalRequest } from '../models/RentalRequest.model.js';
import { ListerProfile } from '../models/ListerProfile.model.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors.js';

export async function createReview(req: Request, res: Response, next: NextFunction) {
  try {
    const rental = await RentalRequest.findById(req.body.rental_id).lean();
    if (!rental) throw new NotFoundError('Rental not found');
    if (rental.status !== 'COMPLETED') {
      throw new BadRequestError('Only completed rentals can be reviewed');
    }

    const lister = await ListerProfile.findById(rental.lister_id).lean();
    const isRenter = String(rental.renter_id) === req.user!.id;
    const isLister = lister && String(lister.user_id) === req.user!.id;
    if (!isRenter && !isLister) {
      throw new ForbiddenError('Not authorized to review this rental');
    }

    const revieweeId = isRenter ? String(lister!.user_id) : String(rental.renter_id);
    if (revieweeId === req.user!.id) {
      throw new BadRequestError('Cannot review yourself');
    }

    const review = await Review.create({
      rental_id: rental._id,
      reviewer_id: req.user!.id,
      reviewee_id: revieweeId,
      product_id: rental.product_id,
      rating: req.body.rating,
      comment: req.body.comment,
    });

    if (isRenter && lister) {
      const agg = await Review.aggregate([
        { $match: { reviewee_id: lister.user_id } },
        { $group: { _id: null, avg: { $avg: '$rating' } } },
      ]);
      if (agg[0]) {
        await ListerProfile.findByIdAndUpdate(lister._id, {
          $set: { average_rating: Number(agg[0].avg.toFixed(2)) },
        });
      }
    }

    return sendSuccess(res, review, 'Review submitted', 201);
  } catch (err) {
    next(err);
  }
}

export async function getProductReviews(req: Request, res: Response, next: NextFunction) {
  try {
    const reviews = await Review.find({ product_id: req.params.id })
      .populate('reviewer_id', 'full_name avatar_url')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, reviews, 'Product reviews retrieved');
  } catch (err) {
    next(err);
  }
}

export async function getUserReviews(req: Request, res: Response, next: NextFunction) {
  try {
    const reviews = await Review.find({ reviewee_id: req.params.id })
      .populate('reviewer_id', 'full_name avatar_url')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, reviews, 'User reviews retrieved');
  } catch (err) {
    next(err);
  }
}

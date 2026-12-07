import type { NextFunction, Request, Response } from 'express';
import { Wishlist } from '../models/Wishlist.model.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { BadRequestError } from '../utils/errors.js';

export async function getWishlist(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await Wishlist.find({ user_id: req.user!.id })
      .populate({
        path: 'product_id',
        match: { status: 'APPROVED' },
        select: 'title images rental_price_per_day city public_location lister_id',
        populate: { path: 'lister_id', select: 'business_name lister_type' },
      })
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(
      res,
      items.filter((i) => i.product_id),
      'Wishlist retrieved'
    );
  } catch (err) {
    next(err);
  }
}

export async function addToWishlist(req: Request, res: Response, next: NextFunction) {
  try {
    const { product_id } = req.body;
    if (!product_id) throw new BadRequestError('product_id is required');
    const item = await Wishlist.findOneAndUpdate(
      { user_id: req.user!.id, product_id },
      { $setOnInsert: { user_id: req.user!.id, product_id } },
      { upsert: true, new: true }
    );
    return sendSuccess(res, item, 'Added to wishlist', 201);
  } catch (err) {
    next(err);
  }
}

export async function removeFromWishlist(req: Request, res: Response, next: NextFunction) {
  try {
    await Wishlist.deleteOne({ user_id: req.user!.id, product_id: req.params.productId });
    return sendSuccess(res, null, 'Removed from wishlist');
  } catch (err) {
    next(err);
  }
}

import { Router } from 'express';
import * as wishlistController from '../controllers/wishlist.controller.js';
import * as reviewController from '../controllers/review.controller.js';
import * as miscController from '../controllers/misc.controller.js';
import { Category } from '../models/Category.model.js';
import { Product } from '../models/Product.model.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  createReviewSchema,
  presignUploadSchema,
  submitVerificationSchema,
} from '../validators/user.validator.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { NotFoundError } from '../utils/errors.js';

export const wishlistRouter = Router();
wishlistRouter.get('/', authenticate, authorize('USER'), wishlistController.getWishlist);
wishlistRouter.post('/', authenticate, authorize('USER'), wishlistController.addToWishlist);
wishlistRouter.delete('/:productId', authenticate, authorize('USER'), wishlistController.removeFromWishlist);

export const reviewRouter = Router();
reviewRouter.post('/', authenticate, validate({ body: createReviewSchema }), reviewController.createReview);
reviewRouter.get('/users/:id', reviewController.getUserReviews);

export const notificationRouter = Router();
notificationRouter.get('/', authenticate, miscController.getNotifications);
notificationRouter.patch('/:id/read', authenticate, miscController.markNotificationRead);

export const uploadRouter = Router();
uploadRouter.post('/presign', authenticate, validate({ body: presignUploadSchema }), miscController.presignUpload);

export const verificationRouter = Router();
verificationRouter.post('/submit', authenticate, validate({ body: submitVerificationSchema }), miscController.submitVerification);
verificationRouter.get('/status', authenticate, miscController.getVerificationStatus);

export const categoryRouter = Router();
categoryRouter.get('/', async (_req, res, next) => {
  try {
    const categories = await Category.find({ is_active: true }).sort({ name: 1 }).lean();
    return sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
});
categoryRouter.get('/:id', async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id).lean();
    if (!category) throw new NotFoundError('Category not found');
    return sendSuccess(res, category);
  } catch (err) {
    next(err);
  }
});
categoryRouter.get('/:id/products', async (req, res, next) => {
  try {
    const products = await Product.find({ category_id: req.params.id, status: 'APPROVED' })
      .select('-blocked_dates -__v')
      .lean();
    return sendSuccess(res, products);
  } catch (err) {
    next(err);
  }
});

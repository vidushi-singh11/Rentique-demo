import { Router } from 'express';
import * as productController from '../controllers/product.controller.js';
import * as reviewController from '../controllers/review.controller.js';
import { authenticate, optionalAuthenticate } from '../middleware/authenticate.js';
import { authorize, requireListerProfile } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  createProductSchema,
  productQuerySchema,
  updateAvailabilitySchema,
  updateProductSchema,
} from '../validators/product.validator.js';

const router = Router();

router.get('/', validate({ query: productQuerySchema }), productController.listProducts);
router.get('/search', validate({ query: productQuerySchema }), productController.listProducts);
router.get('/nearby', productController.listNearby);
router.get('/my-listings', authenticate, authorize('LISTER'), requireListerProfile, productController.myListings);
router.get('/my-listings/:id', authenticate, authorize('LISTER'), requireListerProfile, productController.myListingById);

router.get('/:id', optionalAuthenticate, productController.getProduct);
router.post('/', authenticate, authorize('LISTER'), requireListerProfile, validate({ body: createProductSchema }), productController.createProduct);
router.put('/:id', authenticate, authorize('LISTER'), requireListerProfile, validate({ body: updateProductSchema }), productController.updateProduct);
router.delete('/:id', authenticate, authorize('LISTER'), requireListerProfile, productController.deleteProduct);

router.get('/:id/availability', productController.getAvailability);
router.post('/:id/check-availability', productController.checkAvailability);
router.put(
  '/:id/availability',
  authenticate,
  authorize('LISTER'),
  requireListerProfile,
  validate({ body: updateAvailabilitySchema }),
  productController.updateAvailability
);

router.get('/:id/reviews', reviewController.getProductReviews);

export default router;

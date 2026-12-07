import { Router } from 'express';
import * as rentalController from '../controllers/rental.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize, requireListerProfile } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  cancelRentalSchema,
  createInquirySchema,
  createRentalSchema,
  estimateRentalSchema,
  updateRentalStatusSchema,
} from '../validators/rental.validator.js';

export const rentalRouter = Router();
rentalRouter.post('/estimate', validate({ body: estimateRentalSchema }), rentalController.estimate);
rentalRouter.post('/', authenticate, authorize('USER'), validate({ body: createRentalSchema }), rentalController.createRental);
rentalRouter.get('/my-requests', authenticate, authorize('USER'), rentalController.myRequests);
rentalRouter.get('/my-listings', authenticate, authorize('LISTER'), requireListerProfile, rentalController.myListingRequests);
rentalRouter.get('/:id', authenticate, rentalController.getRentalById);
rentalRouter.patch('/:id/status', authenticate, authorize('LISTER'), validate({ body: updateRentalStatusSchema }), rentalController.updateStatus);
rentalRouter.post('/:id/cancel', authenticate, validate({ body: cancelRentalSchema }), rentalController.cancel);

export const inquiryRouter = Router();
inquiryRouter.post('/', authenticate, authorize('USER'), validate({ body: createInquirySchema }), rentalController.createInquiry);

import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { listerProfileSchema, updateProfileSchema } from '../validators/user.validator.js';

export const userRouter = Router();
userRouter.get('/profile', authenticate, userController.getMyProfile);
userRouter.put('/profile', authenticate, validate({ body: updateProfileSchema }), userController.updateMyProfile);
userRouter.delete('/account', authenticate, userController.deleteAccount);
userRouter.get('/:id', userController.getPublicProfile);

export const listerRouter = Router();
listerRouter.post('/profile', authenticate, authorize('LISTER'), validate({ body: listerProfileSchema }), userController.createListerProfile);
listerRouter.put('/profile', authenticate, authorize('LISTER'), validate({ body: listerProfileSchema.partial() }), userController.updateListerProfile);

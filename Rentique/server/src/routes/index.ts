import { Router } from 'express';
import authRoutes from './auth.routes.js';
import { userRouter, listerRouter } from './user.routes.js';
import productRoutes from './product.routes.js';
import { rentalRouter, inquiryRouter } from './rental.routes.js';
import {
  categoryRouter,
  notificationRouter,
  reviewRouter,
  uploadRouter,
  verificationRouter,
  wishlistRouter,
} from './misc.routes.js';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ success: true, message: 'Rentique API healthy' });
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRouter);
apiRouter.use('/lister', listerRouter);
apiRouter.use('/products', productRoutes);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/rentals', rentalRouter);
apiRouter.use('/inquiries', inquiryRouter);
apiRouter.use('/wishlist', wishlistRouter);
apiRouter.use('/reviews', reviewRouter);
apiRouter.use('/notifications', notificationRouter);
apiRouter.use('/uploads', uploadRouter);
apiRouter.use('/verification', verificationRouter);

export default apiRouter;

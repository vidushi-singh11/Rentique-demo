import type { NextFunction, Request, Response } from 'express';
import { Product } from '../models/Product.model.js';
import * as productService from '../services/product.service.js';
import * as availabilityService from '../services/availability.service.js';
import { sendPaginated, sendSuccess } from '../utils/apiResponse.js';
import { BadRequestError } from '../utils/errors.js';

export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const { items, pagination } = await productService.listProducts(req.query as Record<string, never>);
    return sendPaginated(res, items, pagination, 'Products retrieved');
  } catch (err) {
    next(err);
  }
}

export async function listNearby(req: Request, res: Response, next: NextFunction) {
  try {
    const lng = Number(req.query.lng);
    const lat = Number(req.query.lat);
    const radius = req.query.radius ? Number(req.query.radius) : 25;
    if (Number.isNaN(lng) || Number.isNaN(lat)) {
      throw new BadRequestError('Valid lng and lat query params required');
    }
    const items = await productService.listNearbyProducts(lng, lat, radius);
    return sendSuccess(res, items, 'Nearby products retrieved');
  } catch (err) {
    next(err);
  }
}

export async function myListings(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await Product.find({ lister_id: req.user!.listerProfileId })
      .populate('category_id', 'name slug')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, items, 'Lister products retrieved');
  } catch (err) {
    next(err);
  }
}

export async function myListingById(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await Product.findOne({
      _id: String(req.params.id),
      lister_id: req.user!.listerProfileId,
    })
      .populate('category_id', 'name slug')
      .lean();
    if (!item) {
      res.status(404).json({
        success: false,
        message: 'Listing not found',
        error: { code: 'PRODUCT_NOT_FOUND' },
      });
      return;
    }
    return sendSuccess(res, item, 'Lister product retrieved');
  } catch (err) {
    next(err);
  }
}

export async function getProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productService.getProductById(String(req.params.id), req.user);
    return sendSuccess(res, product, 'Product retrieved');
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const created = await productService.createProduct(req.user!.listerProfileId!, req.body);
    return sendSuccess(res, created, 'Listing created', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await productService.updateProduct(
      String(req.params.id),
      req.user!.listerProfileId,
      req.body
    );
    return sendSuccess(res, updated, 'Listing updated');
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    await productService.deactivateProduct(String(req.params.id), req.user!.listerProfileId);
    return sendSuccess(res, null, 'Listing deactivated');
  } catch (err) {
    next(err);
  }
}

export async function getAvailability(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await availabilityService.getProductAvailability(String(req.params.id));
    return sendSuccess(res, data, 'Availability retrieved');
  } catch (err) {
    next(err);
  }
}

export async function checkAvailability(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await availabilityService.checkDatesAvailable(
      String(req.params.id),
      req.body.start_date,
      req.body.end_date
    );
    return sendSuccess(res, result, 'Availability checked');
  } catch (err) {
    next(err);
  }
}

export async function updateAvailability(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await productService.updateProductAvailability(
      String(req.params.id),
      req.user!.listerProfileId,
      req.body.blocked_dates
    );
    return sendSuccess(res, data, 'Availability updated');
  } catch (err) {
    next(err);
  }
}

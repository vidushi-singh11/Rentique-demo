import { Category } from '../models/Category.model.js';
import { Product } from '../models/Product.model.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { toUtcDateOnly } from '../utils/dateUtils.js';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listProducts(query: {
  q?: string;
  category_id?: string;
  category?: string;
  occasion?: string;
  gender_style?: string;
  size?: string;
  colour?: string;
  brand?: string;
  condition?: string;
  city?: string;
  min_price?: number;
  max_price?: number;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const filter: Record<string, unknown> = { status: 'APPROVED' };

  if (query.q) {
    filter.$text = { $search: query.q };
  }
  if (query.category_id) {
    filter.category_id = query.category_id;
  } else if (query.category) {
    const slug = query.category.toLowerCase();
    if (slug === 'clothing') {
      const cats = await Category.find({ slug: { $in: ['ethnic-wear', 'western-wear'] } })
        .select('_id')
        .lean();
      filter.category_id = { $in: cats.map((c) => c._id) };
    } else if (slug === 'accessories') {
      const cats = await Category.find({
        slug: { $in: ['jewellery', 'handbags', 'footwear', 'accessories'] },
      })
        .select('_id')
        .lean();
      filter.category_id = { $in: cats.map((c) => c._id) };
    } else {
      const cat = await Category.findOne({ slug }).select('_id').lean();
      if (cat) filter.category_id = cat._id;
    }
  }
  if (query.occasion) filter.occasion = query.occasion;
  if (query.gender_style) filter.gender_style = query.gender_style;
  if (query.size) filter.size = query.size;
  if (query.colour) filter.colour = new RegExp(`^${escapeRegex(query.colour)}$`, 'i');
  if (query.brand) filter.brand = new RegExp(escapeRegex(query.brand), 'i');
  if (query.condition) filter.condition = query.condition;
  if (query.city) filter.city = new RegExp(escapeRegex(query.city), 'i');

  if (query.min_price !== undefined || query.max_price !== undefined) {
    const priceFilter: Record<string, number> = {};
    if (query.min_price !== undefined) priceFilter.$gte = query.min_price;
    if (query.max_price !== undefined) priceFilter.$lte = query.max_price;
    filter.rental_price_per_day = priceFilter;
  }

  let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
  if (query.sort === 'price_asc') sortOption = { rental_price_per_day: 1 };
  else if (query.sort === 'price_desc') sortOption = { rental_price_per_day: -1 };
  else if (query.sort === 'popular') sortOption = { views_count: -1 };

  const page = query.page || 1;
  const limit = query.limit || 12;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .select('-blocked_dates -__v')
      .populate('lister_id', 'business_name lister_type verification_status public_location')
      .populate('category_id', 'name slug')
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function listNearbyProducts(lng: number, lat: number, maxDistanceKm = 25, limit = 12) {
  return Product.find({
    status: 'APPROVED',
    geo_location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
        $maxDistance: maxDistanceKm * 1000,
      },
    },
  })
    .select('-blocked_dates -__v')
    .populate('lister_id', 'business_name lister_type verification_status public_location')
    .limit(limit)
    .lean();
}

export async function getProductById(
  productId: string,
  viewer?: { role?: string; listerProfileId?: string }
) {
  const product = await Product.findById(productId)
    .populate({
      path: 'lister_id',
      select: 'user_id lister_type business_name public_location verification_status contact_visibility completed_rentals_count average_rating',
      populate: { path: 'user_id', select: 'full_name avatar_url' },
    })
    .populate('category_id', 'name slug')
    .lean();

  if (!product) {
    throw new NotFoundError('Product not found', 'PRODUCT_NOT_FOUND');
  }

  const isOwner =
    viewer?.listerProfileId &&
    String((product.lister_id as { _id?: unknown })?._id || product.lister_id) ===
      viewer.listerProfileId;

  if (product.status !== 'APPROVED' && !isOwner) {
    throw new NotFoundError('Product not found', 'PRODUCT_NOT_FOUND');
  }

  if (product.status === 'APPROVED') {
    await Product.updateOne({ _id: productId }, { $inc: { views_count: 1 } });
  }

  return product;
}

export async function createProduct(
  listerProfileId: string,
  input: Record<string, unknown> & { coordinates?: [number, number]; is_draft?: boolean }
) {
  const { coordinates, is_draft, ...rest } = input;
  const doc = await Product.create({
    ...rest,
    lister_id: listerProfileId,
    status: is_draft ? 'DRAFT' : 'APPROVED',
    ...(coordinates ? { geo_location: { type: 'Point', coordinates } } : {}),
  });
  return doc;
}

export async function updateProduct(
  productId: string,
  listerProfileId: string | undefined,
  input: Record<string, unknown> & { coordinates?: [number, number] }
) {
  const { coordinates, ...rest } = input;
  const query = { _id: productId, lister_id: listerProfileId };

  const updated = await Product.findOneAndUpdate(
    query,
    {
      $set: {
        ...rest,
        ...(coordinates ? { geo_location: { type: 'Point', coordinates } } : {}),
      },
    },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new ForbiddenError('Listing not found or access denied');
  }
  return updated;
}

export async function deactivateProduct(
  productId: string,
  listerProfileId: string | undefined
) {
  const query = { _id: productId, lister_id: listerProfileId };

  const updated = await Product.findOneAndUpdate(
    query,
    { $set: { status: 'INACTIVE' } },
    { new: true }
  );
  if (!updated) {
    throw new ForbiddenError('Listing not found or access denied');
  }
  return updated;
}

export async function updateProductAvailability(
  productId: string,
  listerProfileId: string | undefined,
  blockedDates: Array<{ start_date: string; end_date: string; status: 'BLOCKED' | 'MAINTENANCE' }>
) {
  const query = { _id: productId, lister_id: listerProfileId };

  const normalized = blockedDates.map((b) => ({
    start_date: toUtcDateOnly(b.start_date),
    end_date: toUtcDateOnly(b.end_date),
    status: b.status,
  }));

  const updated = await Product.findOneAndUpdate(
    query,
    { $set: { blocked_dates: normalized } },
    { new: true }
  );

  if (!updated) {
    throw new ForbiddenError('Listing not found or access denied');
  }
  return updated.blocked_dates;
}

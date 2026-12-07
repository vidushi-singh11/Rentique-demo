import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type ProductCondition = 'BRAND_NEW' | 'LIKE_NEW' | 'GENTLY_USED' | 'USED' | 'NEEDS_ATTENTION';
export type ProductStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'INACTIVE';
export type ImageType = 'FRONT' | 'BACK' | 'SIDE' | 'DETAIL' | 'DAMAGE';

export interface IProductImage {
  _id: Types.ObjectId;
  image_url: string;
  image_type: ImageType;
  is_primary: boolean;
  display_order: number;
  created_at: Date;
}

export interface IBlockedDateRange {
  _id: Types.ObjectId;
  start_date: Date;
  end_date: Date;
  status: 'BLOCKED' | 'MAINTENANCE';
  created_at: Date;
}

export interface IProduct extends Document {
  lister_id: Types.ObjectId;
  category_id: Types.ObjectId;
  title: string;
  description: string;
  brand?: string;
  gender_style: 'MEN' | 'WOMEN' | 'UNISEX';
  size: string;
  colour: string;
  material?: string;
  occasion: string[];
  condition: ProductCondition;
  usage_count: number;
  condition_notes?: string;
  rental_price_per_day: number; // integer paise
  security_deposit: number; // integer paise
  cleaning_fee: number; // integer paise
  delivery_fee: number; // integer paise
  late_fee_per_day: number; // integer paise
  min_duration: number;
  max_duration?: number;
  city: string;
  state?: string;
  public_location: string;
  pickup_available: boolean;
  delivery_available: boolean;
  geo_location?: {
    type: 'Point';
    coordinates: [number, number];
  };
  images: IProductImage[];
  blocked_dates: IBlockedDateRange[];
  status: ProductStatus;
  rejection_reason?: string;
  views_count: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProductImageSchema = new Schema<IProductImage>({
  image_url: { type: String, required: true },
  image_type: {
    type: String,
    enum: ['FRONT', 'BACK', 'SIDE', 'DETAIL', 'DAMAGE'],
    default: 'FRONT',
  },
  is_primary: { type: Boolean, default: false },
  display_order: { type: Number, default: 0 },
  created_at: { type: Date, default: Date.now },
});

const BlockedDateRangeSchema = new Schema<IBlockedDateRange>({
  start_date: { type: Date, required: true },
  end_date: { type: Date, required: true },
  status: { type: String, enum: ['BLOCKED', 'MAINTENANCE'], default: 'BLOCKED' },
  created_at: { type: Date, default: Date.now },
});

const ProductSchema = new Schema<IProduct>(
  {
    lister_id: { type: Schema.Types.ObjectId, ref: 'ListerProfile', required: true },
    category_id: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    brand: { type: String, trim: true, maxlength: 100 },
    gender_style: { type: String, enum: ['MEN', 'WOMEN', 'UNISEX'], default: 'UNISEX' },
    size: { type: String, required: true, trim: true },
    colour: { type: String, required: true, trim: true },
    material: { type: String, trim: true },
    occasion: { type: [String], default: [] },
    condition: {
      type: String,
      enum: ['BRAND_NEW', 'LIKE_NEW', 'GENTLY_USED', 'USED', 'NEEDS_ATTENTION'],
      required: true,
    },
    usage_count: { type: Number, default: 0, min: 0 },
    condition_notes: { type: String, trim: true, maxlength: 1000 },
    rental_price_per_day: { type: Number, required: true, min: 0 },
    security_deposit: { type: Number, required: true, min: 0, default: 0 },
    cleaning_fee: { type: Number, min: 0, default: 0 },
    delivery_fee: { type: Number, min: 0, default: 0 },
    late_fee_per_day: { type: Number, min: 0, default: 0 },
    min_duration: { type: Number, default: 1, min: 1 },
    max_duration: { type: Number, min: 1 },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    public_location: { type: String, required: true, trim: true },
    pickup_available: { type: Boolean, default: true },
    delivery_available: { type: Boolean, default: false },
    geo_location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
    images: {
      type: [ProductImageSchema],
      validate: {
        validator: (arr: IProductImage[]) => arr.length <= 8,
        message: 'Maximum 8 images allowed per product',
      },
      default: [],
    },
    blocked_dates: { type: [BlockedDateRangeSchema], default: [] },
    status: {
      type: String,
      enum: ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'INACTIVE'],
      default: 'PENDING',
    },
    rejection_reason: { type: String, trim: true },
    views_count: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ProductSchema.index({ lister_id: 1 });
ProductSchema.index({ category_id: 1, status: 1 });
ProductSchema.index({ city: 1, status: 1, rental_price_per_day: 1 });
ProductSchema.index({ geo_location: '2dsphere' });
ProductSchema.index({ title: 'text', description: 'text', brand: 'text', colour: 'text', occasion: 'text' });

export const Product = mongoose.model<IProduct>('Product', ProductSchema);

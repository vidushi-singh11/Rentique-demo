import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type RentalStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'AWAITING_PAYMENT'
  | 'CONFIRMED'
  | 'READY_FOR_PICKUP'
  | 'IN_RENTAL'
  | 'RETURN_PENDING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DISPUTED';

export interface IRentalRequest extends Document {
  product_id: Types.ObjectId;
  renter_id: Types.ObjectId;
  lister_id: Types.ObjectId;
  start_date: Date;
  end_date: Date;
  rental_days: number;
  daily_price_snapshot: number; // paise
  rental_amount: number; // paise
  security_deposit: number; // paise
  additional_charges: number; // paise
  total_amount: number; // paise
  delivery_option: 'PICKUP' | 'DELIVERY';
  renter_note?: string;
  cancellation_reason?: string;
  status: RentalStatus;
  createdAt: Date;
  updatedAt: Date;
}

const RentalRequestSchema = new Schema<IRentalRequest>(
  {
    product_id: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    renter_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lister_id: { type: Schema.Types.ObjectId, ref: 'ListerProfile', required: true },
    start_date: { type: Date, required: true },
    end_date: { type: Date, required: true },
    rental_days: { type: Number, required: true, min: 1 },
    daily_price_snapshot: { type: Number, required: true, min: 0 },
    rental_amount: { type: Number, required: true, min: 0 },
    security_deposit: { type: Number, required: true, min: 0 },
    additional_charges: { type: Number, required: true, min: 0, default: 0 },
    total_amount: { type: Number, required: true, min: 0 },
    delivery_option: { type: String, enum: ['PICKUP', 'DELIVERY'], default: 'PICKUP' },
    renter_note: { type: String, trim: true, maxlength: 1000 },
    cancellation_reason: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: [
        'REQUESTED',
        'ACCEPTED',
        'REJECTED',
        'AWAITING_PAYMENT',
        'CONFIRMED',
        'READY_FOR_PICKUP',
        'IN_RENTAL',
        'RETURN_PENDING',
        'COMPLETED',
        'CANCELLED',
        'DISPUTED',
      ],
      default: 'REQUESTED',
    },
  },
  { timestamps: true }
);

RentalRequestSchema.index({ renter_id: 1, createdAt: -1 });
RentalRequestSchema.index({ lister_id: 1, status: 1 });
RentalRequestSchema.index({ product_id: 1, status: 1 });

export const RentalRequest = mongoose.model<IRentalRequest>('RentalRequest', RentalRequestSchema);

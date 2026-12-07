import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IReview extends Document {
  rental_id: Types.ObjectId;
  reviewer_id: Types.ObjectId;
  reviewee_id: Types.ObjectId;
  product_id: Types.ObjectId;
  rating: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    rental_id: { type: Schema.Types.ObjectId, ref: 'RentalRequest', required: true },
    reviewer_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reviewee_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    product_id: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1500 },
  },
  { timestamps: true }
);

ReviewSchema.index({ rental_id: 1, reviewer_id: 1 }, { unique: true });
ReviewSchema.index({ product_id: 1, createdAt: -1 });

export const Review = mongoose.model<IReview>('Review', ReviewSchema);

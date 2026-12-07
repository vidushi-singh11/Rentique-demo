import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IBookedDate extends Document {
  product_id: Types.ObjectId;
  date: Date;
  rental_id: Types.ObjectId;
}

const BookedDateSchema = new Schema<IBookedDate>({
  product_id: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  date: { type: Date, required: true },
  rental_id: { type: Schema.Types.ObjectId, ref: 'RentalRequest', required: true },
});

// Atomic double-booking lock: only one confirmed rental can claim a product+day
BookedDateSchema.index({ product_id: 1, date: 1 }, { unique: true });
BookedDateSchema.index({ rental_id: 1 });

export const BookedDate = mongoose.model<IBookedDate>('BookedDate', BookedDateSchema);

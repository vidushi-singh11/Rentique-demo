import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IInquiry extends Document {
  product_id: Types.ObjectId;
  renter_id: Types.ObjectId;
  lister_id: Types.ObjectId;
  start_date?: Date;
  end_date?: Date;
  delivery_option: 'PICKUP' | 'DELIVERY';
  message: string;
  createdAt: Date;
}

const InquirySchema = new Schema<IInquiry>(
  {
    product_id: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    renter_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lister_id: { type: Schema.Types.ObjectId, ref: 'ListerProfile', required: true },
    start_date: { type: Date },
    end_date: { type: Date },
    delivery_option: { type: String, enum: ['PICKUP', 'DELIVERY'], default: 'PICKUP' },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
  },
  { timestamps: true }
);

InquirySchema.index({ lister_id: 1, createdAt: -1 });

export const Inquiry = mongoose.model<IInquiry>('Inquiry', InquirySchema);

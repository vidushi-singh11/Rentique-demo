import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IVerificationRequest extends Document {
  user_id: Types.ObjectId;
  verification_type: 'INDIVIDUAL' | 'BUSINESS';
  document_key: string;
  business_name?: string;
  gstin?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejection_reason?: string;
  reviewed_by?: Types.ObjectId;
  reviewed_at?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const VerificationRequestSchema = new Schema<IVerificationRequest>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    verification_type: { type: String, enum: ['INDIVIDUAL', 'BUSINESS'], required: true },
    document_key: { type: String, required: true },
    business_name: { type: String, trim: true },
    gstin: { type: String, trim: true },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
    rejection_reason: { type: String, trim: true },
    reviewed_by: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewed_at: { type: Date },
  },
  { timestamps: true }
);

VerificationRequestSchema.index({ user_id: 1, createdAt: -1 });
VerificationRequestSchema.index({ status: 1 });

export const VerificationRequest = mongoose.model<IVerificationRequest>(
  'VerificationRequest',
  VerificationRequestSchema
);

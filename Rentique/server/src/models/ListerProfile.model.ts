import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type ListerType = 'INDIVIDUAL' | 'BUSINESS';
export type VerificationStatus = 'NOT_VERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
export type ContactVisibility = 'PLATFORM_ONLY' | 'WHATSAPP' | 'PHONE' | 'ALL';

export interface IListerProfile extends Document {
  user_id: Types.ObjectId;
  lister_type: ListerType;
  business_name?: string;
  business_description?: string;
  gstin?: string;
  public_location: string;
  geo_location?: {
    type: 'Point';
    coordinates: [number, number];
  };
  verification_status: VerificationStatus;
  contact_visibility: ContactVisibility;
  completed_rentals_count: number;
  average_rating: number;
  createdAt: Date;
  updatedAt: Date;
}

const ListerProfileSchema = new Schema<IListerProfile>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    lister_type: { type: String, enum: ['INDIVIDUAL', 'BUSINESS'], required: true },
    business_name: { type: String, trim: true, maxlength: 150 },
    business_description: { type: String, trim: true, maxlength: 1000 },
    gstin: { type: String, trim: true, select: false },
    public_location: { type: String, required: true, trim: true },
    geo_location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
    verification_status: {
      type: String,
      enum: ['NOT_VERIFIED', 'PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED'],
      default: 'NOT_VERIFIED',
    },
    contact_visibility: {
      type: String,
      enum: ['PLATFORM_ONLY', 'WHATSAPP', 'PHONE', 'ALL'],
      default: 'PLATFORM_ONLY',
    },
    completed_rentals_count: { type: Number, default: 0 },
    average_rating: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ListerProfileSchema.index({ geo_location: '2dsphere' });

export const ListerProfile = mongoose.model<IListerProfile>('ListerProfile', ListerProfileSchema);

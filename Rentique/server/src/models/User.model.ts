import mongoose, { Schema, type Document } from 'mongoose';

export type UserRole = 'USER' | 'LISTER';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED';

export interface IRefreshTokenEntry {
  token_hash: string;
  expires_at: Date;
  created_at: Date;
}

export interface IUser extends Document {
  full_name: string;
  email: string;
  phone?: string;
  password_hash: string;
  avatar_url?: string;
  city: string;
  state: string;
  role: UserRole;
  status: AccountStatus;
  email_verified: boolean;
  phone_verified: boolean;
  email_verification_token_hash?: string;
  email_verification_expires?: Date;
  otp_hash?: string;
  otp_expires?: Date;
  password_reset_token_hash?: string;
  password_reset_expires?: Date;
  refresh_tokens: IRefreshTokenEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const RefreshTokenSchema = new Schema<IRefreshTokenEntry>(
  {
    token_hash: { type: String, required: true },
    expires_at: { type: Date, required: true },
    created_at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    full_name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, sparse: true },
    password_hash: { type: String, required: true, select: false },
    avatar_url: { type: String },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    role: { type: String, enum: ['USER', 'LISTER'], default: 'USER' },
    status: { type: String, enum: ['ACTIVE', 'SUSPENDED'], default: 'ACTIVE' },
    email_verified: { type: Boolean, default: false },
    phone_verified: { type: Boolean, default: false },
    email_verification_token_hash: { type: String, select: false },
    email_verification_expires: { type: Date, select: false },
    otp_hash: { type: String, select: false },
    otp_expires: { type: Date, select: false },
    password_reset_token_hash: { type: String, select: false },
    password_reset_expires: { type: Date, select: false },
    refresh_tokens: { type: [RefreshTokenSchema], default: [], select: false },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', UserSchema);

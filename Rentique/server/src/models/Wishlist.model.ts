import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IWishlist extends Document {
  user_id: Types.ObjectId;
  product_id: Types.ObjectId;
  createdAt: Date;
}

const WishlistSchema = new Schema<IWishlist>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    product_id: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  },
  { timestamps: true }
);

WishlistSchema.index({ user_id: 1, product_id: 1 }, { unique: true });

export const Wishlist = mongoose.model<IWishlist>('Wishlist', WishlistSchema);

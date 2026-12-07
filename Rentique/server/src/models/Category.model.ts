import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ICategory extends Document {
  name: string;
  slug: string;
  parent_id?: Types.ObjectId | null;
  ancestors: Types.ObjectId[];
  description?: string;
  is_active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    parent_id: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
    ancestors: { type: [Schema.Types.ObjectId], ref: 'Category', default: [] },
    description: { type: String, trim: true },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

CategorySchema.index({ parent_id: 1, is_active: 1 });

export const Category = mongoose.model<ICategory>('Category', CategorySchema);

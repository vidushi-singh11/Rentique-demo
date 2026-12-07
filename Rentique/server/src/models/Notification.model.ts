import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface INotification extends Document {
  user_id: Types.ObjectId;
  title: string;
  message: string;
  notification_type: string;
  reference_id?: Types.ObjectId;
  is_read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    notification_type: { type: String, required: true },
    reference_id: { type: Schema.Types.ObjectId },
    is_read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

NotificationSchema.index({ user_id: 1, is_read: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);

import type { NextFunction, Request, Response } from 'express';
import { Notification } from '../models/Notification.model.js';
import { VerificationRequest } from '../models/VerificationRequest.model.js';
import { ListerProfile } from '../models/ListerProfile.model.js';
import { createPresignedUploadUrl } from '../services/storage.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { NotFoundError } from '../utils/errors.js';

export async function getNotifications(req: Request, res: Response, next: NextFunction) {
  try {
    const notifications = await Notification.find({ user_id: req.user!.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return sendSuccess(res, notifications, 'Notifications retrieved');
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user!.id },
      { $set: { is_read: true } },
      { new: true }
    );
    if (!updated) throw new NotFoundError('Notification not found');
    return sendSuccess(res, updated, 'Notification marked as read');
  } catch (err) {
    next(err);
  }
}

export async function presignUpload(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await createPresignedUploadUrl(
      req.user!.id,
      req.body.folder,
      req.body.content_type,
      req.body.file_name
    );
    return sendSuccess(res, result, 'Presigned upload generated');
  } catch (err) {
    next(err);
  }
}

export async function submitVerification(req: Request, res: Response, next: NextFunction) {
  try {
    const doc = await VerificationRequest.create({
      ...req.body,
      user_id: req.user!.id,
      status: 'PENDING',
    });
    await ListerProfile.findOneAndUpdate(
      { user_id: req.user!.id },
      { $set: { verification_status: 'PENDING' } }
    );
    return sendSuccess(res, doc, 'Verification submitted', 201);
  } catch (err) {
    next(err);
  }
}

export async function getVerificationStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const latest = await VerificationRequest.findOne({ user_id: req.user!.id })
      .select('-document_key')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, latest, 'Verification status retrieved');
  } catch (err) {
    next(err);
  }
}

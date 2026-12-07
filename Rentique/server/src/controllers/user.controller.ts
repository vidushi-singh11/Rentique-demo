import type { NextFunction, Request, Response } from 'express';
import { User } from '../models/User.model.js';
import { ListerProfile } from '../models/ListerProfile.model.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ConflictError, NotFoundError } from '../utils/errors.js';

export async function getMyProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.user!.id).lean();
    if (!user) throw new NotFoundError('User not found');
    const listerProfile = await ListerProfile.findOne({ user_id: user._id }).lean();
    return sendSuccess(res, { ...user, listerProfile });
  } catch (err) {
    next(err);
  }
}

export async function updateMyProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await User.findByIdAndUpdate(
      req.user!.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).lean();
    return sendSuccess(res, updated, 'Profile updated');
  } catch (err) {
    next(err);
  }
}

export async function getPublicProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.params.id)
      .select('full_name avatar_url city state createdAt')
      .lean();
    if (!user) throw new NotFoundError('User not found');
    const listerProfile = await ListerProfile.findOne({ user_id: user._id })
      .select('lister_type business_name business_description public_location verification_status contact_visibility completed_rentals_count average_rating')
      .lean();
    return sendSuccess(res, { ...user, listerProfile });
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(req: Request, res: Response, next: NextFunction) {
  try {
    await User.findByIdAndUpdate(req.user!.id, {
      $set: { status: 'SUSPENDED', refresh_tokens: [] },
    });
    return sendSuccess(res, null, 'Account deactivated');
  } catch (err) {
    next(err);
  }
}

export async function createListerProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const existing = await ListerProfile.findOne({ user_id: req.user!.id });
    if (existing) {
      throw new ConflictError('Lister profile already exists');
    }

    const { coordinates, ...rest } = req.body;
    const profile = await ListerProfile.create({
      ...rest,
      user_id: req.user!.id,
      ...(coordinates ? { geo_location: { type: 'Point', coordinates } } : {}),
    });

    return sendSuccess(res, profile, 'Lister profile created', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateListerProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const { coordinates, ...rest } = req.body;
    const updated = await ListerProfile.findOneAndUpdate(
      { user_id: req.user!.id },
      {
        $set: {
          ...rest,
          ...(coordinates ? { geo_location: { type: 'Point', coordinates } } : {}),
        },
      },
      { new: true, runValidators: true }
    );
    if (!updated) throw new NotFoundError('Lister profile not found');
    return sendSuccess(res, updated, 'Lister profile updated');
  } catch (err) {
    next(err);
  }
}

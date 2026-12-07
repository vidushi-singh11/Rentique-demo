import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { User, type IUser } from '../models/User.model.js';
import { ListerProfile } from '../models/ListerProfile.model.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from '../utils/errors.js';
import { generateOtp, generateRandomToken, sha256 } from '../utils/crypto.js';

const BCRYPT_ROUNDS = 12;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function signAccessToken(user: IUser): string {
  return jwt.sign(
    { sub: String(user._id), role: user.role, email: user.email },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
}

function signRefreshToken(user: IUser): string {
  return jwt.sign(
    { sub: String(user._id), jti: generateRandomToken(16) },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
}

function sanitizeUser(user: IUser) {
  return {
    id: String(user._id),
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    avatar_url: user.avatar_url,
    city: user.city,
    state: user.state,
    role: user.role,
    status: user.status,
    email_verified: user.email_verified,
    phone_verified: user.phone_verified,
  };
}

export async function registerUser(input: {
  full_name: string;
  email: string;
  phone?: string;
  password: string;
  city: string;
  state: string;
  account_type: 'USER' | 'INDIVIDUAL_LISTER' | 'BUSINESS_LISTER';
  business_name?: string;
  public_location?: string;
}) {
  const existing = await User.findOne({ email: input.email.toLowerCase() }).lean();
  if (existing) {
    throw new ConflictError('Email is already registered', 'EMAIL_EXISTS');
  }

  const password_hash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const emailVerifyToken = generateRandomToken(24);
  const isLister = input.account_type !== 'USER';

  const user = await User.create({
    full_name: input.full_name,
    email: input.email.toLowerCase(),
    phone: input.phone,
    password_hash,
    city: input.city,
    state: input.state,
    role: isLister ? 'LISTER' : 'USER',
    email_verification_token_hash: sha256(emailVerifyToken),
    email_verification_expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  let listerProfile = null;
  if (isLister) {
    listerProfile = await ListerProfile.create({
      user_id: user._id,
      lister_type: input.account_type === 'BUSINESS_LISTER' ? 'BUSINESS' : 'INDIVIDUAL',
      business_name: input.business_name,
      public_location: input.public_location || `${input.city}, ${input.state}`,
    });
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await User.findByIdAndUpdate(user._id, {
    $push: {
      refresh_tokens: {
        token_hash: sha256(refreshToken),
        expires_at: new Date(Date.now() + REFRESH_TTL_MS),
      },
    },
  });

  if (env.NODE_ENV !== 'production') {
    logger.info({ email: user.email, emailVerifyToken }, 'DEV email verification token');
  }

  return {
    user: { ...sanitizeUser(user), listerProfile },
    accessToken,
    refreshToken,
  };
}

export async function loginUser(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password_hash +refresh_tokens');
  if (!user) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }
  if (user.status === 'SUSPENDED') {
    throw new ForbiddenError('Account is suspended');
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  const now = new Date();
  const activeTokens = (user.refresh_tokens || [])
    .filter((t) => t.expires_at > now)
    .slice(-4);
  activeTokens.push({
    token_hash: sha256(refreshToken),
    expires_at: new Date(Date.now() + REFRESH_TTL_MS),
    created_at: now,
  });

  user.refresh_tokens = activeTokens;
  await user.save();

  const listerProfile = await ListerProfile.findOne({ user_id: user._id }).lean();

  return {
    user: { ...sanitizeUser(user), listerProfile },
    accessToken,
    refreshToken,
  };
}

export async function rotateRefreshToken(rawToken: string) {
  let decoded: { sub: string };
  try {
    decoded = jwt.verify(rawToken, env.JWT_REFRESH_SECRET) as { sub: string };
  } catch {
    throw new UnauthorizedError('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }

  const tokenHash = sha256(rawToken);
  const user = await User.findById(decoded.sub).select('+refresh_tokens');
  if (!user) {
    throw new UnauthorizedError('User not found');
  }
  if (user.status === 'SUSPENDED') {
    throw new ForbiddenError('Account is suspended');
  }

  const now = new Date();
  const matched = user.refresh_tokens.find(
    (t) => t.token_hash === tokenHash && t.expires_at > now
  );
  if (!matched) {
    // Possible token reuse: revoke all sessions
    user.refresh_tokens = [];
    await user.save();
    throw new UnauthorizedError('Refresh token revoked or expired', 'REFRESH_TOKEN_REUSED');
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);

  user.refresh_tokens = user.refresh_tokens
    .filter((t) => t.token_hash !== tokenHash && t.expires_at > now)
    .concat({
      token_hash: sha256(newRefreshToken),
      expires_at: new Date(Date.now() + REFRESH_TTL_MS),
      created_at: now,
    });
  await user.save();

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function logoutUser(rawToken?: string) {
  if (!rawToken) return;
  try {
    const decoded = jwt.verify(rawToken, env.JWT_REFRESH_SECRET) as { sub: string };
    await User.findByIdAndUpdate(decoded.sub, {
      $pull: { refresh_tokens: { token_hash: sha256(rawToken) } },
    });
  } catch {
    // Ignore invalid token on logout
  }
}

export async function requestPasswordReset(email: string) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return {};
  const resetToken = generateRandomToken(24);
  user.password_reset_token_hash = sha256(resetToken);
  user.password_reset_expires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();
  if (env.NODE_ENV !== 'production') {
    logger.info({ email: user.email, resetToken }, 'DEV password reset token');
    return { devResetToken: resetToken };
  }
  return {};
}

export async function resetPassword(token: string, newPassword: string) {
  const user = await User.findOne({
    password_reset_token_hash: sha256(token),
    password_reset_expires: { $gt: new Date() },
  }).select('+password_reset_token_hash +password_reset_expires +refresh_tokens');

  if (!user) {
    throw new BadRequestError('Invalid or expired password reset token', 'INVALID_RESET_TOKEN');
  }

  user.password_hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.password_reset_token_hash = undefined;
  user.password_reset_expires = undefined;
  user.refresh_tokens = [];
  await user.save();
}

export async function verifyEmail(token: string) {
  const user = await User.findOne({
    email_verification_token_hash: sha256(token),
    email_verification_expires: { $gt: new Date() },
  });
  if (!user) {
    throw new BadRequestError('Invalid or expired email verification token', 'INVALID_TOKEN');
  }
  user.email_verified = true;
  user.email_verification_token_hash = undefined;
  user.email_verification_expires = undefined;
  await user.save();
}

export async function sendPhoneOtp(userId: string, phone: string) {
  const otp = generateOtp(6);
  await User.findByIdAndUpdate(userId, {
    phone,
    otp_hash: sha256(otp),
    otp_expires: new Date(Date.now() + 10 * 60 * 1000),
  });
  if (env.NODE_ENV !== 'production') {
    logger.info({ userId, phone, otp }, 'DEV phone OTP');
    return { devOtp: otp };
  }
  return {};
}

export async function verifyPhoneOtp(userId: string, phone: string, otp: string) {
  const user = await User.findOne({
    _id: userId,
    phone,
    otp_hash: sha256(otp),
    otp_expires: { $gt: new Date() },
  });
  if (!user) {
    throw new BadRequestError('Invalid or expired OTP', 'INVALID_OTP');
  }
  user.phone_verified = true;
  user.otp_hash = undefined;
  user.otp_expires = undefined;
  await user.save();
}

export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId).lean();
  if (!user) throw new UnauthorizedError('User not found');
  const listerProfile = await ListerProfile.findOne({ user_id: user._id }).lean();
  return { ...sanitizeUser(user as unknown as IUser), listerProfile };
}

import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env.js';
import { cloudinary, s3Client } from '../config/storage.js';
import { generateRandomToken } from '../utils/crypto.js';

export async function createPresignedUploadUrl(
  userId: string,
  folder: 'product-images' | 'profile-images' | 'verification-documents' | 'condition-reports',
  contentType: string,
  fileName: string
) {
  const ext = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() : 'jpg';
  const objectKey = `${folder}/${userId}/${Date.now()}-${generateRandomToken(8)}.${ext}`;

  if (env.STORAGE_PROVIDER === 's3' && s3Client) {
    const command = new PutObjectCommand({
      Bucket: env.AWS_S3_BUCKET,
      Key: objectKey,
      ContentType: contentType,
    });
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });
    const publicUrl =
      folder === 'product-images' || folder === 'profile-images'
        ? `https://${env.AWS_S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${objectKey}`
        : undefined;

    return { provider: 's3', objectKey, uploadUrl, publicUrl };
  }

  if (env.STORAGE_PROVIDER === 'cloudinary' && env.CLOUDINARY_API_SECRET) {
    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = {
      timestamp,
      folder: `rentique/${folder}/${userId}`,
      type:
        folder === 'verification-documents' || folder === 'condition-reports'
          ? 'authenticated'
          : 'upload',
    };
    const signature = cloudinary.utils.api_sign_request(paramsToSign, env.CLOUDINARY_API_SECRET);
    return {
      provider: 'cloudinary',
      objectKey,
      signature,
      timestamp,
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      apiKey: env.CLOUDINARY_API_KEY,
      params: paramsToSign,
    };
  }

  // Local dev fallback stub when cloud keys are not configured
  return {
    provider: 'stub',
    objectKey,
    uploadUrl: `https://storage.local.rentique.test/upload/${objectKey}`,
    publicUrl: `https://storage.local.rentique.test/${objectKey}`,
  };
}

export async function getSignedPrivateDownloadUrl(objectKey: string): Promise<string> {
  if (env.STORAGE_PROVIDER === 's3' && s3Client) {
    const command = new GetObjectCommand({
      Bucket: env.AWS_S3_BUCKET,
      Key: objectKey,
    });
    return getSignedUrl(s3Client, command, { expiresIn: 120 });
  }
  return `https://storage.local.rentique.test/private/${objectKey}`;
}

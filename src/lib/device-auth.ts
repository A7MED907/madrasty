import crypto from 'crypto';
import { UAParser } from 'ua-parser-js';
import { NextRequest } from 'next/server';

const TOKEN_SECRET = process.env.DEVICE_TOKEN_SECRET || 'madrasty_dev_secret_key_8e72fa91c4b7201de83d9a1c';
const IP_SALT = process.env.IP_SALT || 'madrasty_dev_salt_6b4a2d8f9e110c7';
export const COOKIE_NAME = 'madrasty_device_token';

/**
 * Creates an HMAC-SHA256 signature for a device ID and timestamp
 */
export function signDeviceToken(deviceId: string): string {
  const issuedAt = Date.now().toString();
  const payload = `${deviceId}:${issuedAt}`;
  const hmac = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
  return `${deviceId}.${issuedAt}.${hmac}`;
}

/**
 * Verifies a device token and extracts the device ID
 */
export function verifyDeviceToken(token: string | null | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [deviceId, issuedAt, providedHmac] = parts;
  const payload = `${deviceId}:${issuedAt}`;
  const expectedHmac = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');

  // Timing safe comparison to prevent timing attacks
  const providedBuffer = Buffer.from(providedHmac);
  const expectedBuffer = Buffer.from(expectedHmac);

  if (providedBuffer.length !== expectedBuffer.length) return null;
  if (!crypto.timingSafeEqual(providedBuffer, expectedBuffer)) return null;

  // Ensure deviceId is a valid UUID for PostgreSQL compatibility
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(deviceId);
  if (!isUuid) return null;

  return deviceId;
}

/**
 * Computes a salted SHA-256 hash of an IP address.
 * No raw IP address is ever stored in the database.
 */
export function hashIp(ip: string): string {
  const cleanIp = (ip || '127.0.0.1').trim().split(',')[0].trim();
  return crypto.createHmac('sha256', IP_SALT).update(cleanIp).digest('hex');
}

/**
 * Parses user agent string and extracts friendly device/phone model name
 */
export function parseDeviceName(userAgent: string | null | undefined): string {
  if (!userAgent) return 'جهاز غير معروف';

  try {
    const parser = new UAParser(userAgent);
    const result = parser.getResult();

    const vendor = result.device.vendor;
    const model = result.device.model;
    const os = result.os.name;
    const browser = result.browser.name;

    if (vendor && model) {
      return `${vendor} ${model}`;
    }
    if (model) {
      return model;
    }
    if (result.device.type === 'mobile' || result.device.type === 'tablet') {
      return `${os || 'هاتف محمول'}`;
    }
    if (os && browser) {
      return `${browser} (${os})`;
    }
    return os || browser || 'متصفح ويب';
  } catch {
    return 'جهاز هاتف';
  }
}

/**
 * Extracts client IP from standard reverse-proxy headers
 */
export function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return '127.0.0.1';
}

/**
 * Standard cookie options for setting the signed httpOnly token
 */
export const DEVICE_COOKIE_OPTIONS = {
  name: COOKIE_NAME,
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 60 * 60 * 24 * 365, // 1 year retention
};

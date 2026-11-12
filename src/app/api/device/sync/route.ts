import { NextRequest, NextResponse } from 'next/server';
import {
  signDeviceToken,
  verifyDeviceToken,
  hashIp,
  parseDeviceName,
  getClientIp,
  DEVICE_COOKIE_OPTIONS,
  COOKIE_NAME,
} from '@/lib/device-auth';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import {
  fetchClassByCode,
  fetchClassById,
  fetchAllClasses,
  fetchDeviceById,
  upsertDevice,
} from '@/lib/supabase-server';

export async function POST(request: NextRequest) {
  try {
    const rawCookie = request.cookies.get(COOKIE_NAME)?.value;
    const rawHeader = request.headers.get('x-device-token');
    const existingToken = rawCookie || rawHeader;

    let bodyData: { classCode?: string; classId?: string; displayName?: string } = {};
    try {
      bodyData = await request.json();
    } catch {
      // Body can be empty for simple ping/sync
    }

    // Check query params for QR code link (?c=2B)
    const url = new URL(request.url);
    const qrClassCode = url.searchParams.get('c') || bodyData.classCode;

    let boundClass = null;
    if (qrClassCode) {
      boundClass = await fetchClassByCode(qrClassCode);
    } else if (bodyData.classId) {
      boundClass = await fetchClassById(bodyData.classId);
    }

    const verifiedDeviceId = verifyDeviceToken(existingToken);
    let device = verifiedDeviceId ? await fetchDeviceById(verifiedDeviceId) : null;

    // DEMO_MODE: Auto-bind device to default demo class if no class is bound
    const isDemoMode = process.env.DEMO_MODE === 'true';
    if (isDemoMode && !boundClass && (!device || !device.class_id)) {
      boundClass = await fetchClassByCode('1A');
      if (!boundClass) {
        const allClasses = await fetchAllClasses();
        if (allClasses && allClasses.length > 0) {
          boundClass = allClasses[0];
        }
      }
    }

    const userAgent = request.headers.get('user-agent') || '';
    const phoneModel = parseDeviceName(userAgent);
    const ipHash = hashIp(getClientIp(request));

    if (device) {
      // Update device if new class is being bound via QR or display name changed
      const needUpdate =
        (boundClass && device.class_id !== boundClass.id) ||
        (bodyData.displayName && device.display_name !== bodyData.displayName);

      if (needUpdate) {
        device = await upsertDevice({
          id: device.id,
          classId: boundClass ? boundClass.id : device.class_id,
          displayName: bodyData.displayName || device.display_name,
          userAgent: phoneModel,
          ipHash: ipHash,
        });
      }
    } else {
      // Create new device
      device = await upsertDevice({
        classId: boundClass?.id || null,
        displayName: bodyData.displayName || null,
        userAgent: phoneModel,
        ipHash: ipHash,
      });
    }

    const adminSession = getAuthenticatedAdmin(request);
    let currentClass = null;
    if (adminSession && device.class_id) {
      currentClass = await fetchClassById(device.class_id);
    }

    const signedToken = signDeviceToken(device.id);

    // Security Critical: Never expose class_id, class_code or class_name to non-admins
    const responsePayload = {
      deviceId: device.id,
      token: signedToken,
      hasBoundClass: isDemoMode || Boolean(device.class_id),
      displayName: device.display_name,
      canPost: device.can_post,
      blockReason: device.block_reason || null,
      ...(adminSession && currentClass
        ? {
            classId: currentClass.id,
            classCode: currentClass.code,
            className: currentClass.name,
          }
        : {}),
    };

    const response = NextResponse.json(responsePayload);

    // Set signed httpOnly cookie
    response.cookies.set({
      ...DEVICE_COOKIE_OPTIONS,
      value: signedToken,
    });

    return response;
  } catch (error) {
    console.error('Error syncing device:', error);
    return NextResponse.json(
      { error: 'Failed to synchronize device identity' },
      { status: 500 }
    );
  }
}

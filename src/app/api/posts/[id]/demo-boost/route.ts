import { NextRequest, NextResponse } from 'next/server';
import { boostPostLikes } from '@/lib/supabase-server';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Demo boost is only accessible if DEMO_MODE=true on the server
  if (process.env.DEMO_MODE !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing post ID' }, { status: 400 });
    }

    const result = await boostPostLikes(id, 10);
    return NextResponse.json({
      success: true,
      likesCount: result.likesCount,
    });
  } catch (error) {
    console.error('Error boosting post likes:', error);
    return NextResponse.json(
      { error: 'Failed to boost post likes' },
      { status: 500 }
    );
  }
}

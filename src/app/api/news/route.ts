import { NextResponse } from 'next/server';
import { fetchSchoolNews } from '@/lib/supabase-server';

export async function GET() {
  try {
    const news = await fetchSchoolNews();
    return NextResponse.json({ news });
  } catch (error) {
    console.error('Error fetching news:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve school news' },
      { status: 500 }
    );
  }
}

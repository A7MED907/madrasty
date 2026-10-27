import { NextResponse } from 'next/server';
import { fetchSchoolEvents } from '@/lib/supabase-server';

export async function GET() {
  try {
    const events = await fetchSchoolEvents();
    return NextResponse.json({ events });
  } catch (error) {
    console.error('Error fetching events:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve school events' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { mockStats } from '@/lib/mock-data';

export async function GET() {
  // In a real app, these stats would be calculated from the database
  return NextResponse.json(mockStats);
}

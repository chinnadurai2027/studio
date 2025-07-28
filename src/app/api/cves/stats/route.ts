import { NextResponse } from 'next/server';
import { mockStats } from '@/lib/mock-data-temp';

export async function GET() {
  // In a real app, these stats would be calculated from the database
  // which is populated by a CVE data source like the NVD.
  // Using temporary mock data. Replace with your actual data fetching logic.
  return NextResponse.json(mockStats);
}

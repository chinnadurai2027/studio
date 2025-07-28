import { NextResponse } from 'next/server';
import { mockCVEs } from '@/lib/mock-data-temp';

export async function GET(request: Request) {
  // In a real application, you would fetch this data from your database
  // which is populated by a CVE data source like the NVD.
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '1000', 10);

  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;

  // Using temporary mock data. Replace with your actual data fetching logic.
  const results = mockCVEs.slice(startIndex, endIndex);

  return NextResponse.json({
    cves: results,
    total: mockCVEs.length,
    page,
    limit,
  });
}

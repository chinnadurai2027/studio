import { NextResponse } from 'next/server';
import { mockCVEs } from '@/lib/mock-data';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '10', 10);

  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;

  const results = mockCVEs.slice(startIndex, endIndex);

  return NextResponse.json({
    cves: results,
    total: mockCVEs.length,
    page,
    limit,
  });
}

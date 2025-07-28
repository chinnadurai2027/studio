import { NextResponse } from 'next/server';
import { mockCVEs } from '@/lib/mock-data-temp';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  // In a real application, you would fetch this data from your database
  // which is populated by a CVE data source like the NVD.
  const { id } = params;
  
  // Using temporary mock data. Replace with your actual data fetching logic.
  const cve = mockCVEs.find((cve) => cve.id === id);

  if (cve) {
    return NextResponse.json(cve);
  } else {
    return new NextResponse('CVE not found', { status: 404 });
  }
}

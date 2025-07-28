import { NextResponse } from 'next/server';
import { mockCVEs } from '@/lib/mock-data';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const cve = mockCVEs.find((cve) => cve.id === id);

  if (cve) {
    return NextResponse.json(cve);
  } else {
    return new NextResponse('CVE not found', { status: 404 });
  }
}
